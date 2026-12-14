"use client"

// Line — two dots, one straight stroke, eight times.
//
// The straight sibling of /games/enso, with the same brush (enso/brush.ts):
// the sheet is a canvas while the brush is down and an SVG once it lifts.
// A stroke has to start on the full dot and is over when the brush lifts;
// it is then scored (score.ts) on how straight it is, where its ends
// landed and, lightly, how even its pace was, and frozen into an SVG path
// with the line that was asked for dashed over it.
//
// The eight strokes get longer and steeper (plan.ts). From the fifth the
// ring disappears the moment the stroke starts; in the last two the ink
// fades behind the brush (paint.ts). No undo: a touch too short to be a
// stroke is ignored, anything longer is the attempt. A brush held down for
// three seconds runs dry, so a line cannot be crept along.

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
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang, type Localized } from "@/lib/i18n/localize"
import { Brush, ribbons, toPath, TAP } from "../enso/brush"
import { paint } from "./paint"
import { judge, type Verdict } from "./score"
import { DRY_MS, START_R, TOTAL, makeTasks, type Task } from "./plan"
import { C, fill } from "./copy"

const DEVELOP_MS = 480
const BEST_KEY = "line.best"
const RED = "var(--vermilion, #ee4a44)"

// The sheet's side: the full width on a phone unless the screen is too
// short for it, and in the two-column layout as tall as the screen allows.
const SIZES = {
  "--line-col": "max(240px, min(100%, calc(100dvh - 350px)))",
  "--line-row": "max(280px, min(76dvh, 660px, calc(100vw - 3rem - 280px)))",
} as CSSProperties

const SHEET =
  "relative aspect-square w-[var(--line-col)] shrink-0 self-center overflow-hidden md:h-[var(--line-row)] md:w-[var(--line-row)] md:self-start"
const PANEL =
  "relative z-10 flex min-w-0 flex-1 flex-col border-t-[1.5px] border-[var(--ink)] p-[14px] md:border-l-[1.5px] md:border-t-0 md:p-[26px] lg:p-[40px]"

const CSS = `
@keyframes line-in { from { opacity: 0 } to { opacity: 1 } }
.line-develop { animation: line-in ${DEVELOP_MS}ms ease-out both; }
.line-fit { animation: line-in 360ms ease-out 240ms both; }
@media (prefers-reduced-motion: reduce) {
  .line-develop, .line-fit { animation: none; }
}
`

interface Attempt extends Verdict {
  ink: string // the stroke as an SVG path in a 0..1000 box
  thumb: string // the same with fewer points, for the small sheets
  task: Task
  dry: boolean // the brush ran dry before it was lifted
}

interface Live {
  brush: Brush
  id: number // the pointer drawing it
  task: Task
  ink: string
  skew: number // event clock to performance.now()
  t0: number
  dirty: boolean
  raf: number
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const mean = (list: Attempt[]) =>
  list.length ? Math.round((list.reduce((s, a) => s + a.score, 0) / list.length) * 10) / 10 : 0

function noteFor(a: Attempt): Localized {
  if (a.dry) return C.dry
  if (!a.ok) {
    return a.reason === "short"
      ? C.short
      : a.reason === "backwards"
        ? C.backwards
        : a.reason === "bent"
          ? C.bent
          : C.notLine
  }
  if (a.straight >= 85 && a.ends < 60) return C.wide
  if (a.ends >= 85 && a.straight < 60) return C.bows
  if (a.score >= 95) return C.verdict0
  if (a.score >= 88) return C.verdict1
  if (a.score >= 75) return C.verdict2
  return a.score >= 55 ? C.verdict3 : C.verdict4
}

export default function LinePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [phase, setPhase] = useState<"ready" | "drawing" | "reveal">("ready")
  const [tasks, setTasks] = useState<Task[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [nudged, setNudged] = useState(false) // a press that missed the full dot
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const frameRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const live = useRef<Live | null>(null)
  const logged = useRef(false)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const last = attempts[attempts.length - 1]
  const index = phase === "reveal" ? attempts.length - 1 : attempts.length
  const task = tasks[index]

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
    paint(ctx, c.width, s.brush.dabs.concat(s.brush.tip()), s.brush.seed, s.ink, s.task.fade ? performance.now() : null)
  }, [])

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

  // A stroke that lifts while still moving reads to the browser as a scroll
  // fling, and it then swallows the tap that follows, which here is the tap
  // on "next". Taking the sheet's touch events (the brush itself runs on
  // pointer events) keeps the stroke from ever being a scroll.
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

  // Once the stroke is an SVG the canvas under it can go. After a fading
  // round the faded tail stays while the whole stroke develops over it.
  useLayoutEffect(() => {
    if (stage !== "playing" || phase === "drawing") return
    if (phase === "reveal" && last?.task.fade && !calm()) {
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

  // --- the stroke ----------------------------------------------------
  const finish = useCallback(
    (dry: boolean) => {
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
      const v = judge(dabs, s.task)
      const attempt: Attempt = {
        ...v,
        ink: toPath(ribbons(dabs, seed)),
        thumb: toPath(ribbons(dabs, seed, 0, 3)),
        task: s.task,
        dry,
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
    },
    [wipe],
  )

  // Fading ink changes with time, so it repaints every frame; plain ink
  // only when the hand has moved. The same loop watches the brush run dry.
  const loop = useCallback(() => {
    const s = live.current
    if (!s) return
    if (performance.now() - s.t0 > DRY_MS) {
      finish(true)
      return
    }
    if (s.dirty || s.task.fade) {
      s.dirty = false
      repaint()
    }
    s.raf = requestAnimationFrame(loop)
  }, [repaint, finish])

  const stamp = (s: Live, e: PointerEvent) =>
    Number.isFinite(s.skew) && e.timeStamp > 0 ? e.timeStamp + s.skew : performance.now()

  const down = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (phase !== "ready" || live.current || !e.isPrimary || !task) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.preventDefault()
    const c = e.currentTarget
    const r = c.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width
    const y = (e.clientY - r.top) / r.height
    if (Math.hypot(x - task.ax, y - task.ay) > START_R) {
      // not on the dot: nothing is drawn, the stroke is still to come
      setNudged(true)
      return
    }
    try {
      c.setPointerCapture(e.pointerId)
    } catch {
      /* the stroke still works while the pointer stays on the sheet */
    }
    const now = performance.now()
    live.current = {
      brush: new Brush(x, y, now),
      id: e.pointerId,
      task,
      ink: getComputedStyle(c).color,
      skew: e.timeStamp > 0 ? now - e.timeStamp : NaN,
      t0: now,
      dirty: true,
      raf: requestAnimationFrame(loop),
    }
    setNudged(false)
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
    if (s.brush.full) finish(false)
  }

  const up = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = live.current
    if (!s || e.pointerId !== s.id) return
    if (e.type === "pointerup") {
      const r = e.currentTarget.getBoundingClientRect()
      s.brush.add((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, stamp(s, e.nativeEvent))
    }
    finish(false)
  }

  // --- flow ----------------------------------------------------------
  const start = useCallback(() => {
    logged.current = false
    setTasks(makeTasks())
    setAttempts([])
    setNudged(false)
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
      setNudged(false)
      setPhase("ready")
      return
    }
    if (logged.current) return
    logged.current = true
    const score = mean(attempts)
    const prev = loadBest(BEST_KEY)
    if (score > prev) {
      saveBest(BEST_KEY, score)
      setBest(score)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun("line", score)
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
  const pct = (x: number) => fill(p(C.pct), { n: (x * 100).toFixed(1) })
  const keysHint = (txt: string) => (
    <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
      {txt}
    </div>
  )
  const hintFor = (k: Task) => (k.hide && k.fade ? C.bothHint : k.fade ? C.fadeHint : k.hide ? C.hideHint : C.hint)

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={frameRef}
        data-stage={stage}
        data-phase={phase}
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
          <div className="flex min-h-[500px] w-full flex-col items-center justify-center gap-6 p-6 text-center sm:p-8 md:min-h-[var(--line-row)]">
            <p className="max-w-xl text-base sm:text-lg" style={{ ...muted, fontFamily: "var(--font-display)" }}>
              {p(C.intro)}
            </p>
            <button onClick={start} className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
                →
              </span>
            </button>
            {keysHint(p(C.keysStart))}
          </div>
        )}

        {stage === "playing" && task && (
          <>
            <div
              className={SHEET}
              data-sheet
              data-index={index}
              data-ax={task.ax.toFixed(4)}
              data-ay={task.ay.toFixed(4)}
              data-bx={task.bx.toFixed(4)}
              data-by={task.by.toFixed(4)}
              data-hide={task.hide ? "1" : "0"}
              data-fade={task.fade ? "1" : "0"}
            >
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

              {phase === "reveal" && last ? (
                <svg
                  aria-hidden
                  viewBox="0 0 1000 1000"
                  className="pointer-events-none absolute inset-0 z-10 h-full w-full"
                >
                  <path
                    d={last.ink}
                    className={last.task.fade ? "line-develop" : undefined}
                    style={{ fill: "var(--ink)" }}
                  />
                  <Ideal k={last.task} className="line-fit" />
                </svg>
              ) : (
                <Dots k={task} drawing={phase === "drawing"} nudged={nudged} />
              )}

              <div
                className={`pointer-events-none absolute inset-x-0 top-0 z-20 flex items-baseline justify-between gap-2 p-[14px] md:p-[18px] ${label}`}
                style={muted}
              >
                <span>{fill(p(C.count), { n: index + 1, m: TOTAL })}</span>
                {(task.hide || task.fade) && (
                  <span>{[task.hide && p(C.hideTag), task.fade && p(C.fadeTag)].filter(Boolean).join(" · ")}</span>
                )}
              </div>

              {phase === "reveal" && (
                <div
                  className={`line-fit pointer-events-none absolute bottom-0 left-0 z-20 flex items-center gap-2 p-[14px] md:p-[18px] ${label}`}
                  style={muted}
                >
                  <span aria-hidden className="inline-block w-[22px]" style={{ borderTop: `1.5px dashed ${RED}` }} />
                  {p(C.ideal)}
                </div>
              )}
            </div>

            <div className={`${PANEL} min-h-[188px] justify-between gap-[12px]`} aria-live="polite">
              {phase === "reveal" && last ? (
                <div
                  data-reveal
                  data-ok={last.ok ? "1" : "0"}
                  data-reason={last.dry ? "dry" : last.reason}
                  data-score={last.score}
                  data-straight={last.straight}
                  data-ends={last.ends}
                  data-pace={last.pace}
                  className="flex flex-1 items-center justify-between gap-[12px] md:flex-col md:items-start md:justify-center md:gap-[22px]"
                >
                  <div className="min-w-0">
                    <div
                      className="text-[46px] leading-none md:text-[64px] lg:text-[88px]"
                      style={{ ...display, color: last.ok ? "var(--ink)" : RED }}
                    >
                      {last.score.toFixed(1)}
                    </div>
                    <div
                      className="mt-[4px] text-[16px] leading-tight md:mt-[8px] md:text-[20px] lg:text-[24px]"
                      style={display}
                    >
                      {p(noteFor(last))}
                    </div>
                    {last.ok && (
                      <>
                        <div
                          className={`mt-[8px] flex flex-wrap gap-x-[12px] gap-y-[2px] md:mt-[12px] ${label}`}
                          style={muted}
                        >
                          <span>
                            {p(C.straight)} <strong style={{ color: "var(--ink)" }}>{last.straight.toFixed(1)}</strong>
                          </span>
                          <span>
                            {p(C.ends)} <strong style={{ color: "var(--ink)" }}>{last.ends.toFixed(1)}</strong>
                          </span>
                          <span>
                            {p(C.pace)} <strong style={{ color: "var(--ink)" }}>{last.pace}</strong>
                          </span>
                        </div>
                        <div className="mt-[6px] text-[11px] leading-snug md:text-[13px]" style={muted}>
                          {fill(p(C.raw), { a: pct(last.rms), b: pct(last.miss) })}
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-[10px] md:items-start">
                    <button onClick={next} className="btn-primary md:origin-left md:scale-[0.82]" data-next>
                      <span>{attempts.length >= TOTAL ? t("game.results") : t("game.next")}</span>
                      <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
                        →
                      </span>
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
                    {p(hintFor(task))}
                  </p>
                  <p className={label} style={nudged ? { color: RED } : muted} data-nudge={nudged ? "1" : "0"}>
                    {nudged ? p(C.startHere) : p(C.rule)}
                  </p>
                </div>
              )}

              <div className="flex flex-col gap-[6px]">
                <div className={`flex h-[20px] items-end justify-end leading-none ${label}`} style={muted}>
                  {attempts.length > 0 && (
                    <span className="whitespace-nowrap">
                      {p(C.soFar)}{" "}
                      <strong className="text-[18px] tracking-normal md:text-[22px]" style={display}>
                        {mean(attempts).toFixed(1)}
                      </strong>
                    </span>
                  )}
                </div>
                <ul aria-hidden className="grid max-w-[400px] grid-cols-8 gap-[4px] md:gap-[6px]">
                  {Array.from({ length: TOTAL }, (_, i) => (
                    <li
                      key={i}
                      className="aspect-square"
                      style={{
                        border: `1px ${tasks[i]?.hide || tasks[i]?.fade ? "dashed" : "solid"} color-mix(in srgb, var(--ink) ${
                          i === index ? 100 : i < index ? 55 : 28
                        }%, transparent)`,
                      }}
                    >
                      {attempts[i] && <Thumb a={attempts[i]} />}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        {stage === "results" && (
          <>
            {/* all eight strokes on one sheet, the average in the middle */}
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
                <div className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]" style={display} data-final={mean(attempts)}>
                  {mean(attempts).toFixed(1)}
                </div>
                <div className="text-sm uppercase tracking-[0.3em]" style={muted}>
                  {isNewBest ? p(C.newBest) : `${p(C.best)} ${best.toFixed(1)}`}
                </div>
              </div>
            </div>

            <div className={`${PANEL} items-center justify-center gap-[14px] text-center md:gap-[20px]`}>
              <ul className="grid w-full max-w-[400px] grid-cols-4 gap-x-[8px] gap-y-[10px] md:gap-x-[10px]">
                {attempts.map((a, i) => (
                  <li key={i} className="flex min-w-0 flex-col items-center gap-[5px]">
                    <div
                      className="aspect-square w-full"
                      style={{ border: `1px ${a.task.hide || a.task.fade ? "dashed" : "solid"} var(--ink)` }}
                    >
                      <Thumb a={a} fit />
                    </div>
                    <span className="text-[15px] leading-none md:text-[18px]" style={display}>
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
                <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
                  ↻
                </span>
              </button>
              {keysHint(p(C.keysAgain))}
            </div>
          </>
        )}
      </div>
    </GameShell>
  )
}

// The two dots while a stroke is due: the full one to start on, with the
// faint circle a press has to fall inside, and the ring to reach. In a
// hiding round the ring is gone as soon as the brush is down.
function Dots({ k, drawing, nudged }: { k: Task; drawing: boolean; nudged: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 1000" className="pointer-events-none absolute inset-0 z-10 h-full w-full">
      {!drawing && (
        <circle
          cx={k.ax * 1000}
          cy={k.ay * 1000}
          r={START_R * 1000}
          fill="none"
          strokeWidth={1}
          strokeDasharray="3 5"
          vectorEffect="non-scaling-stroke"
          style={{ stroke: nudged ? RED : "color-mix(in srgb, var(--ink) 35%, transparent)" }}
        />
      )}
      <circle cx={k.ax * 1000} cy={k.ay * 1000} r={16} data-dot style={{ fill: "var(--ink)" }} />
      {!(drawing && k.hide) && (
        <g data-ring>
          <circle
            cx={k.bx * 1000}
            cy={k.by * 1000}
            r={24}
            fill="none"
            strokeWidth={1.75}
            vectorEffect="non-scaling-stroke"
            style={{ stroke: "var(--ink)" }}
          />
          <circle cx={k.bx * 1000} cy={k.by * 1000} r={4.5} style={{ fill: "var(--ink)" }} />
        </g>
      )}
    </svg>
  )
}

// The line that was asked for, dot to ring, drawn over the stroke.
function Ideal({ k, className, thin }: { k: Task; className?: string; thin?: boolean }) {
  const ax = k.ax * 1000
  const ay = k.ay * 1000
  const bx = k.bx * 1000
  const by = k.by * 1000
  return (
    <g className={className} fill="none" strokeWidth={thin ? 1 : 1.5} style={{ stroke: RED }}>
      <path
        d={`M${ax} ${ay}L${bx} ${by}`}
        strokeDasharray={thin ? undefined : "7 6"}
        vectorEffect="non-scaling-stroke"
      />
      {!thin && (
        <>
          <circle cx={ax} cy={ay} r={16} vectorEffect="non-scaling-stroke" />
          <circle cx={bx} cy={by} r={24} vectorEffect="non-scaling-stroke" />
        </>
      )}
    </g>
  )
}

function Thumb({ a, fit }: { a: Attempt; fit?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 1000 1000" className="block h-full w-full">
      <path d={a.thumb} style={{ fill: "var(--ink)" }} />
      {fit && <Ideal k={a.task} thin />}
    </svg>
  )
}
