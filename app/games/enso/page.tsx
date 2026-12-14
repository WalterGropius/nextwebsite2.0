"use client"

// Ensō — one stroke, one circle, five times.
//
// The sheet is a canvas while the brush is down and an SVG once it lifts.
// The canvas repaints the whole stroke every frame from the brush's dabs
// (brush.ts): that is what keeps the tip tapered under the pointer and, from
// the fourth circle on, lets the ink fade a moment behind it. When the brush
// lifts, the stroke is scored (score.ts) and frozen into an SVG path that
// follows the theme, with the fitted circle dashed over it.
//
// No undo. A touch too short to be a stroke is ignored; anything longer is
// an attempt, and a stroke that is not a circle scores nothing. A session
// is five circles, its score their average.

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { GameShell } from "@/components/game-shell"
import { logRun } from "@/lib/trainer"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang, type Localized } from "@/lib/i18n/localize"
import { Brush, ribbons, toPath, STEP, TAP, type Dab } from "./brush"
import { judge, type Verdict } from "./score"
import { C, fill } from "./copy"

const TOTAL = 5
const FADE_FROM = 3 // the fourth circle is the first drawn with fading ink
const HOLD_MS = 240 // fresh ink stays this long on a fading sheet…
const FADE_MS = 420 // …then takes this long to go
const TAIL_KEEP = 0.45 // however fast the hand, no more line than this stays in view
const TAIL_FADE = 0.3
const TIP_KEEP = 0.06 // the last bit of line never fades, so a resting brush still shows
const TIP_FADE = 0.05
const RUB_R = 0.08 // radius of the soft rubber that takes the old ink off
const RUB_EVERY = 3 // one rub every so many dabs
const DEVELOP_MS = 480
const BEST_KEY = "enso.best"
const RED = "var(--vermilion, #ee4a44)"

// The sheet's side: the full width on a phone unless the screen is too
// short for it, and in the two-column layout as tall as the screen allows.
const SIZES = {
  "--enso-col": "max(240px, min(100%, calc(100dvh - 330px)))",
  "--enso-row": "max(280px, min(76dvh, 660px, calc(100vw - 3rem - 280px)))",
} as CSSProperties

const SHEET =
  "relative aspect-square w-[var(--enso-col)] shrink-0 self-center overflow-hidden md:h-[var(--enso-row)] md:w-[var(--enso-row)] md:self-start"
const PANEL =
  "relative z-10 flex min-w-0 flex-1 flex-col border-t-[1.5px] border-[var(--ink)] p-[14px] md:border-l-[1.5px] md:border-t-0 md:p-[26px] lg:p-[40px]"

const CSS = `
@keyframes enso-in { from { opacity: 0 } to { opacity: 1 } }
.enso-develop { animation: enso-in ${DEVELOP_MS}ms ease-out both; }
.enso-fit { animation: enso-in 360ms ease-out 240ms both; }
@media (prefers-reduced-motion: reduce) {
  .enso-develop, .enso-fit { animation: none; }
}
`

interface Attempt extends Verdict {
  ink: string // the stroke as an SVG path in a 0..1000 box
  thumb: string // the same with fewer points, for the small sheets
  fading: boolean
}

interface Live {
  brush: Brush
  id: number // the pointer drawing it
  fading: boolean
  ink: string
  skew: number // event clock to performance.now()
  dirty: boolean
  raf: number
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const mean = (list: Attempt[]) =>
  list.length ? Math.round((list.reduce((s, a) => s + a.score, 0) / list.length) * 10) / 10 : 0

function playSfx(path: string, volume = 0.4) {
  try {
    const a = new Audio(path)
    a.volume = volume
    a.play().catch(() => {})
  } catch {
    /* no-op */
  }
}

function loadBest(): number {
  try {
    const n = Number(localStorage.getItem(BEST_KEY))
    return Number.isFinite(n) ? n : 0
  } catch {
    return 0
  }
}

function saveBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n))
  } catch {
    /* no-op */
  }
}

// A soft round rubber: full strength in the middle, nothing at the rim.
let rubber: HTMLCanvasElement | null = null
function getRubber() {
  if (rubber) return rubber
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  if (g) {
    const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (let i = 0; i <= 8; i++) {
      const r = i / 8
      soft.addColorStop(r, `rgba(0,0,0,${((1 - r * r) * (1 - r * r)).toFixed(4)})`)
    }
    g.fillStyle = soft
    g.fillRect(0, 0, 64, 64)
  }
  rubber = c
  return c
}

// Paint a stroke onto a square canvas `side` device pixels wide. With `now`
// set the ink is fading: only the last moment of the line is laid down, and
// the rubber then takes it off towards the old end, a little at a time.
// Rubbing out, rather than painting pale, keeps the edge of the fading
// stroke as crisp as the fresh part.
function paint(
  ctx: CanvasRenderingContext2D,
  side: number,
  dabs: Dab[],
  seed: number,
  ink: string,
  now: number | null,
) {
  ctx.globalCompositeOperation = "source-over"
  ctx.globalAlpha = 1
  ctx.clearRect(0, 0, side, side)
  ctx.fillStyle = ink

  const lay = (from: number) => {
    ctx.beginPath()
    for (const poly of ribbons(dabs, seed, from)) {
      ctx.moveTo(poly[0] * side, poly[1] * side)
      for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i] * side, poly[i + 1] * side)
      ctx.closePath()
    }
    ctx.fill()
  }
  if (now === null) {
    lay(0)
    return
  }

  // How much of its ink dab i still has. Never falls along the line.
  const n = dabs.length
  const total = (n - 1) * STEP
  const left = (i: number) => {
    const behind = total - i * STEP
    if (behind <= TIP_KEEP) return 1
    const age = now - dabs[i].t
    const byTime = age <= HOLD_MS ? 1 : Math.pow(clamp01(1 - (age - HOLD_MS) / FADE_MS), 1.5)
    const byReach = clamp01(1 - (behind - TAIL_KEEP) / TAIL_FADE)
    const byTip = clamp01(1 - (behind - TIP_KEEP) / TIP_FADE)
    return Math.max(Math.min(byTime, byReach), byTip)
  }
  let from = 0
  while (from < n - 1 && left(from) <= 0.004) from++
  lay(from)

  // Any point of the line sits under about `stack` rubs' worth of rubber,
  // so each rub takes only its share and the fade comes out as a smooth
  // run. It starts a little before the cut end so that end is gone.
  const stack = ((16 / 15) * RUB_R) / (RUB_EVERY * STEP)
  const size = RUB_R * 2 * side
  const soft = getRubber()
  ctx.globalCompositeOperation = "destination-out"
  for (let i = Math.max(0, from - Math.ceil(RUB_R / STEP)); i < n; i += RUB_EVERY) {
    const a = left(i)
    if (a >= 0.999) break
    ctx.globalAlpha = a <= 0.004 ? 1 : 1 - Math.pow(a, 1 / stack)
    ctx.drawImage(soft, dabs[i].x * side - size / 2, dabs[i].y * side - size / 2, size, size)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = "source-over"
}

function noteFor(a: Attempt): Localized {
  if (!a.ok) return C.notCircle
  if (a.size < 1) return C.tooSmall
  if (a.open >= 12) return C.open
  if (a.extra >= 70) return C.over
  if (a.score >= 95) return C.verdict0
  if (a.score >= 88) return C.verdict1
  if (a.score >= 78) return C.verdict2
  return a.score >= 60 ? C.verdict3 : C.verdict4
}

export default function EnsoPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [phase, setPhase] = useState<"ready" | "drawing" | "reveal">("ready")
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const frameRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const live = useRef<Live | null>(null)

  useEffect(() => setBest(loadBest()), [])

  const last = attempts[attempts.length - 1]
  const index = phase === "reveal" ? attempts.length - 1 : attempts.length
  const fading = index >= FADE_FROM

  // --- the canvas ----------------------------------------------------
  const wipe = useCallback(() => {
    const c = canvasRef.current
    c?.getContext("2d")?.clearRect(0, 0, c.width, c.height)
  }, [])

  const repaint = useCallback(() => {
    const s = live.current
    const c = canvasRef.current
    const ctx = c?.getContext("2d")
    if (!s || !c || !ctx) return
    paint(ctx, c.width, s.brush.dabs.concat(s.brush.tip()), s.brush.seed, s.ink, s.fading ? performance.now() : null)
  }, [])

  // Fading ink changes with time, so it repaints every frame; plain ink
  // only when the hand has moved.
  const loop = useCallback(() => {
    const s = live.current
    if (!s) return
    if (s.dirty || s.fading) {
      s.dirty = false
      repaint()
    }
    s.raf = requestAnimationFrame(loop)
  }, [repaint])

  // The backing store follows the sheet's size and the screen's density.
  useLayoutEffect(() => {
    const c = canvasRef.current
    if (stage !== "playing" || !c) return
    const fit = () => {
      const px = Math.max(1, Math.round(c.clientWidth * Math.min(window.devicePixelRatio || 1, 3)))
      if (c.width === px && c.height === px) return
      c.width = px
      c.height = px
      repaint()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    window.addEventListener("resize", fit)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", fit)
    }
  }, [stage, repaint])

  // Once the stroke is an SVG the canvas under it can go. After a fading
  // round the faded tail stays while the whole stroke develops over it.
  useLayoutEffect(() => {
    if (stage !== "playing" || phase === "drawing") return
    if (phase === "reveal" && last?.fading && !calm()) {
      const id = window.setTimeout(wipe, DEVELOP_MS + 40)
      return () => {
        window.clearTimeout(id)
        wipe()
      }
    }
    wipe()
  }, [stage, phase, last, wipe])

  useEffect(
    () => () => {
      if (live.current) cancelAnimationFrame(live.current.raf)
      live.current = null
    },
    [],
  )

  // A stroke that lifts while still moving reads to the browser as a scroll
  // fling, and it then swallows the tap that follows (the one on "next").
  // Taking the sheet's touch events keeps the stroke from ever being a
  // scroll; the brush itself runs on pointer events.
  useEffect(() => {
    const c = canvasRef.current
    if (stage !== "playing" || !c) return
    const take = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault()
    }
    c.addEventListener("touchstart", take, { passive: false })
    c.addEventListener("touchmove", take, { passive: false })
    return () => {
      c.removeEventListener("touchstart", take)
      c.removeEventListener("touchmove", take)
    }
  }, [stage])

  // --- the stroke ----------------------------------------------------
  const finish = useCallback(() => {
    const s = live.current
    if (!s) return
    live.current = null
    cancelAnimationFrame(s.raf)
    try {
      canvasRef.current?.releasePointerCapture(s.id)
    } catch {
      /* already released */
    }
    s.brush.end()
    if (s.brush.length < TAP) {
      // A touch, not a stroke: the sheet is still clean.
      wipe()
      setPhase("ready")
      return
    }
    const { dabs, seed } = s.brush
    const v = judge(dabs)
    const attempt: Attempt = {
      ...v,
      ink: toPath(ribbons(dabs, seed)),
      thumb: toPath(ribbons(dabs, seed, 0, 3)),
      fading: s.fading,
    }
    setAttempts((list) => [...list, attempt])
    setPhase("reveal")
    if (!v.ok) playSfx("/incorrect.wav", 0.3)
    else if (v.score >= 95) playSfx("/wow.wav", 0.4)
    else if (v.score >= 85) playSfx("/correct.wav", 0.35)
    try {
      navigator.vibrate?.(v.ok ? 12 : [24, 40, 24])
    } catch {
      /* no-op */
    }
  }, [wipe])

  const stamp = (s: Live, e: PointerEvent) =>
    Number.isFinite(s.skew) && e.timeStamp > 0 ? e.timeStamp + s.skew : performance.now()

  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phase !== "ready" || live.current || !e.isPrimary) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.preventDefault()
    const c = e.currentTarget
    try {
      c.setPointerCapture(e.pointerId)
    } catch {
      /* the stroke still works while the pointer stays on the sheet */
    }
    const r = c.getBoundingClientRect()
    const now = performance.now()
    live.current = {
      brush: new Brush((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, now),
      id: e.pointerId,
      fading: attempts.length >= FADE_FROM,
      ink: getComputedStyle(c).color,
      skew: e.timeStamp > 0 ? now - e.timeStamp : NaN,
      dirty: true,
      raf: requestAnimationFrame(loop),
    }
    setPhase("drawing")
  }

  const move = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = live.current
    if (!s || e.pointerId !== s.id) return
    const r = e.currentTarget.getBoundingClientRect()
    const native = e.nativeEvent
    // Every sample the browser folded into this event, not just the last.
    const folded = typeof native.getCoalescedEvents === "function" ? native.getCoalescedEvents() : []
    for (const ev of folded.length ? folded : [native]) {
      s.brush.add((ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height, stamp(s, ev))
    }
    s.dirty = true
    if (s.brush.full) finish()
  }

  const up = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = live.current
    if (!s || e.pointerId !== s.id) return
    if (e.type === "pointerup") {
      const r = e.currentTarget.getBoundingClientRect()
      s.brush.add((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, stamp(s, e.nativeEvent))
    }
    finish()
  }

  // --- flow ----------------------------------------------------------
  const start = useCallback(() => {
    setAttempts([])
    setPhase("ready")
    setIsNewBest(false)
    setStage("playing")
    requestAnimationFrame(() =>
      frameRef.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" }),
    )
  }, [])

  const next = useCallback(() => {
    if (phase !== "reveal") return
    if (attempts.length < TOTAL) {
      setPhase("ready")
      return
    }
    const score = mean(attempts)
    const prev = loadBest()
    if (score > prev) {
      saveBest(score)
      setBest(score)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun("enso", score)
    setStage("results")
  }, [phase, attempts])

  // Keyboard: Enter or Space starts, moves to the next sheet, plays again.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.key !== "Enter" && e.key !== " ") return
      if ((e.target as HTMLElement | null)?.closest?.("a, button, input, select, textarea")) return
      if (stage !== "playing") {
        e.preventDefault()
        start()
      } else if (phase === "reveal") {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, phase, start, next])

  const display: CSSProperties = { fontFamily: "var(--font-display)", color: "var(--ink)" }
  const muted: CSSProperties = { color: "var(--text-muted)" }
  const label = "text-[11px] uppercase tracking-[0.14em] md:text-[13px] md:tracking-[0.2em]"
  const keysHint = (txt: string) => (
    <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
      {txt}
    </div>
  )

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={frameRef}
        className="relative flex w-full scroll-mt-[96px] flex-col md:flex-row lg:scroll-mt-[140px]"
        style={{ ...SIZES, background: "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)" }}
      >
        {/* ink frame: decorative only, so the wobble never touches the stroke */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-40"
          style={{ border: "1.5px solid var(--ink)", filter: "url(#ink-wobble)" }}
        />

        {stage === "intro" && (
          <div className="flex min-h-[500px] w-full flex-col items-center justify-center gap-6 p-6 text-center sm:p-8 md:min-h-[var(--enso-row)]">
            <p className="max-w-xl text-base sm:text-lg" style={{ ...muted, fontFamily: "var(--font-display)" }}>
              {p(C.intro)}
            </p>
            <button onClick={start} className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
            </button>
            {keysHint(p(C.keysStart))}
          </div>
        )}

        {stage === "playing" && (
          <>
            <div className={SHEET}>
              <canvas
                ref={canvasRef}
                aria-label={p(C.sheet)}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onLostPointerCapture={up}
                onContextMenu={(e) => e.preventDefault()}
                className="absolute inset-0 block h-full w-full select-none"
                style={{
                  touchAction: "none",
                  color: "var(--ink)",
                  cursor: phase === "ready" ? "crosshair" : phase === "drawing" ? "none" : "default",
                  WebkitTouchCallout: "none",
                  WebkitTapHighlightColor: "transparent",
                }}
              />

              {phase === "reveal" && last && (
                <svg
                  aria-hidden
                  viewBox="0 0 1000 1000"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                >
                  <path d={last.ink} className={last.fading ? "enso-develop" : undefined} style={{ fill: "var(--ink)" }} />
                  {last.ok && <Fit a={last} className="enso-fit" />}
                </svg>
              )}

              <div
                className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-baseline justify-between gap-2 p-[14px] md:p-[18px] ${label}`}
                style={muted}
              >
                <span>{fill(p(C.count), { n: index + 1, m: TOTAL })}</span>
                {fading && <span>{p(C.fadeTag)}</span>}
              </div>

              {phase === "reveal" && last?.ok && (
                <div
                  className={`enso-fit pointer-events-none absolute bottom-0 left-0 z-20 flex items-center gap-2 p-[14px] md:p-[18px] ${label}`}
                  style={muted}
                >
                  <span aria-hidden className="inline-block w-[22px]" style={{ borderTop: `1.5px dashed ${RED}` }} />
                  {p(C.fit)}
                </div>
              )}
            </div>

            <div className={`${PANEL} min-h-[168px] justify-between gap-[12px]`} aria-live="polite">
              {phase === "reveal" && last ? (
                <div className="flex flex-1 items-center justify-between gap-[12px] md:flex-col md:items-start md:justify-center md:gap-[22px]">
                  <div className="min-w-0">
                    <div
                      className="text-[46px] leading-none md:text-[64px] lg:text-[88px]"
                      style={{ ...display, color: last.ok ? "var(--ink)" : RED }}
                    >
                      {last.score.toFixed(1)}
                    </div>
                    <div className="mt-[4px] text-[16px] leading-tight md:mt-[8px] md:text-[20px] lg:text-[24px]" style={display}>
                      {p(noteFor(last))}
                    </div>
                    {last.ok && (
                      <div className={`mt-[8px] flex flex-wrap gap-x-[12px] gap-y-[2px] md:mt-[12px] ${label}`} style={muted}>
                        <span>
                          {p(C.roundness)} <strong style={{ color: "var(--ink)" }}>{last.roundness.toFixed(1)}</strong>
                        </span>
                        <span>
                          {p(C.closure)} <strong style={{ color: "var(--ink)" }}>{last.closure.toFixed(1)}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-[10px] md:items-start">
                    <button onClick={next} className="btn-primary md:origin-left md:scale-[0.82]">
                      <span>{attempts.length >= TOTAL ? t("game.results") : t("game.next")}</span>
                      <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
                    </button>
                    {keysHint(p(C.keysNext))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col justify-center gap-[6px] md:gap-[12px]">
                  <p
                    className="text-[21px] leading-tight md:text-[26px] lg:text-[34px]"
                    style={{ ...display, opacity: phase === "drawing" ? 0.45 : 1, transition: "opacity 0.2s" }}
                  >
                    {p(fading ? C.fadeHint : C.hint)}
                  </p>
                  <p className={label} style={muted}>
                    {p(C.rule)}
                  </p>
                </div>
              )}

              <div className="flex h-[40px] items-end justify-between gap-[12px] md:h-[52px]">
                <ul aria-hidden className="flex gap-[6px] md:gap-[8px]">
                  {Array.from({ length: TOTAL }, (_, i) => (
                    <li
                      key={i}
                      className="h-[40px] w-[40px] md:h-[52px] md:w-[52px]"
                      style={{
                        border: `1px ${i >= FADE_FROM ? "dashed" : "solid"} color-mix(in srgb, var(--ink) ${
                          i === index ? 100 : i < index ? 55 : 28
                        }%, transparent)`,
                      }}
                    >
                      {attempts[i] && <Thumb a={attempts[i]} />}
                    </li>
                  ))}
                </ul>
                {attempts.length > 0 && (
                  <div className={`whitespace-nowrap text-right leading-none ${label}`} style={muted}>
                    {p(C.soFar)}{" "}
                    <strong className="text-[18px] tracking-normal md:text-[22px]" style={display}>
                      {mean(attempts).toFixed(1)}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {stage === "results" && (
          <>
            {/* all five strokes on one sheet, the average in the middle */}
            <div className={SHEET}>
              <svg aria-hidden viewBox="0 0 1000 1000" className="absolute inset-0 h-full w-full">
                {attempts.map((a, i) => (
                  <path key={i} d={a.thumb} style={{ fill: "var(--ink)", opacity: 0.16 }} />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-[10px] text-center md:gap-[16px]">
                <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
                  {t("game.final")}
                </div>
                <div className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]" style={display}>
                  {mean(attempts).toFixed(1)}
                </div>
                <div className="text-sm uppercase tracking-[0.3em]" style={muted}>
                  {isNewBest ? p(C.newBest) : `${p(C.best)} ${best.toFixed(1)}`}
                </div>
              </div>
            </div>

            <div className={`${PANEL} items-center justify-center gap-[16px] text-center md:gap-[22px]`}>
              <ul className="flex w-full max-w-[520px] items-start justify-center gap-[6px] md:gap-[10px]">
                {attempts.map((a, i) => (
                  <li key={i} className="flex min-w-0 max-w-[96px] flex-1 flex-col items-center gap-[6px]">
                    <div
                      className="aspect-square w-full"
                      style={{ border: `1px ${a.fading ? "dashed" : "solid"} var(--ink)` }}
                    >
                      <Thumb a={a} fit />
                    </div>
                    <span className="text-[15px] leading-none md:text-[19px]" style={display}>
                      {a.score.toFixed(1)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="max-w-[420px] text-[12px] leading-snug md:text-[14px]" style={muted}>
                {fill(p(C.average), { n: TOTAL })}
                <br />
                {p(C.legend)}
              </div>
              <button onClick={start} className="btn-primary">
                <span>{t("game.again")}</span>
                <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
              </button>
              {keysHint(p(C.keysAgain))}
            </div>
          </>
        )}
      </div>
    </GameShell>
  )
}

// The circle the stroke fits best, with its centre marked.
function Fit({ a, className, thin }: { a: Attempt; className?: string; thin?: boolean }) {
  const x = a.cx * 1000
  const y = a.cy * 1000
  const arm = thin ? 26 : 13
  return (
    <g className={className} fill="none" strokeWidth={thin ? 1 : 1.5} style={{ stroke: RED }}>
      <circle
        cx={x}
        cy={y}
        r={a.r * 1000}
        strokeDasharray={thin ? undefined : "7 6"}
        vectorEffect="non-scaling-stroke"
      />
      <path d={`M${x - arm} ${y}H${x + arm}M${x} ${y - arm}V${y + arm}`} vectorEffect="non-scaling-stroke" />
    </g>
  )
}

function Thumb({ a, fit }: { a: Attempt; fit?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 1000" className="block h-full w-full">
      <path d={a.thumb} style={{ fill: "var(--ink)" }} />
      {fit && a.ok && <Fit a={a} thin />}
    </svg>
  )
}
