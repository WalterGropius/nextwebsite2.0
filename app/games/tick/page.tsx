"use client"

// Tick — how long is five seconds, with no clock to look at?
//
// The screen names a duration. You press and hold (the pad, or the space
// bar), and let go when you think it has passed. While you hold, nothing on
// the page moves in time: no bar, no pulse, nothing to count along with.
// Only once you let go do two ink bars show the target and your hold, and
// how far apart they are. Six holds between 3 and 13 seconds; the last
// three add something quiet that tries to throw the count.

import { useCallback, useEffect, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import {
  FULL_WITHIN,
  MIN_HOLD_MS,
  ROUNDS,
  ROUND_MAX,
  ZERO_AT,
  distractionAt,
  errorOf,
  leanOf,
  limitMs,
  makeRun,
  mean,
  pointsFor,
  type Distraction,
} from "./lib"
import { C, fill } from "./copy"

const BEST_KEY = "tick.best"
// the pad and the reveal that replaces it stand in the same box
const PANEL = "h-[236px] sm:h-[264px]"
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"

interface Round {
  target: number // seconds asked for
  held: number // milliseconds held
  err: number // signed, as a fraction of the target
  points: number
}
type Phase = "ready" | "holding" | "reveal"
type Note = "" | "tap" | "void" | "over"
interface Hold {
  t0: number
  source: "pointer" | "key"
  pointerId: number
}

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

// Event times run on performance.now()'s clock in every current browser,
// and say when the press happened rather than when the handler got to it.
// Where they do not share that clock, fall back to now.
function stamp(e: { timeStamp: number }) {
  const now = performance.now()
  return e.timeStamp > 0 && Math.abs(now - e.timeStamp) < 1000 ? e.timeStamp : now
}

// The thing that tries to throw the count. "digits" are random figures at
// an irregular rate; "count" counts up, but clearly too fast or clearly too
// slow and never evenly, so it cannot be read as a clock. With reduced
// motion the figure stays in one place and simply changes.
function Distractor({ kind, still }: { kind: Exclude<Distraction, "none">; still: boolean }) {
  const [mark, setMark] = useState<{ text: string; x: number; y: number } | null>(null)
  const ref = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    let id = 0
    let n = 0
    const pace = kind === "count" ? (Math.random() < 0.5 ? [400, 900] : [1250, 1950]) : [320, 1150]
    const step = () => {
      n += 1
      const roam = kind === "digits" && !still
      setMark({
        text: kind === "count" ? String(n) : String(Math.floor(Math.random() * 10)),
        x: roam ? 10 + Math.random() * 80 : 50,
        y: roam ? (Math.random() < 0.5 ? 6 + Math.random() * 16 : 74 + Math.random() * 12) : 12,
      })
      id = window.setTimeout(step, pace[0] + Math.random() * (pace[1] - pace[0]))
    }
    id = window.setTimeout(step, 250 + Math.random() * 500)
    return () => window.clearTimeout(id)
  }, [kind, still])

  useEffect(() => {
    if (still || !mark) return
    ref.current?.animate?.([{ opacity: 0 }, { opacity: 0.5 }], { duration: 140, easing: "ease-out" })
  }, [mark, still])

  if (!mark) return null
  return (
    <span
      ref={ref}
      aria-hidden
      data-distractor={kind}
      className="pointer-events-none absolute text-[34px] leading-none"
      style={{
        left: `${mark.x}%`,
        top: `${mark.y}%`,
        transform: "translateX(-50%)",
        opacity: 0.5,
        fontFamily: "var(--font-display)",
      }}
    >
      {mark.text}
    </span>
  )
}

export default function TickPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [targets, setTargets] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const [phase, setPhaseState] = useState<Phase>("ready")
  const [note, setNote] = useState<Note>("")
  const [rounds, setRounds] = useState<Round[]>([])
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)
  const [still, setStill] = useState(false)

  // The hold itself lives in refs: a release can arrive before React has
  // rendered the press, and must still find it.
  const phaseRef = useRef<Phase>("ready")
  const hold = useRef<Hold | null>(null)
  const limit = useRef(0)
  const logged = useRef(false)
  const frameRef = useRef<HTMLDivElement | null>(null)

  // The pad takes its own touch events (the hold runs on pointer events), so
  // a long press is never the browser's: no callout, no selection, no scroll.
  const padRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    const take = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault()
    }
    el.addEventListener("touchstart", take, { passive: false })
    el.addEventListener("touchmove", take, { passive: false })
  }, [])

  const target = targets[index] ?? 0
  const total = rounds.reduce((s, r) => s + r.points, 0)

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next
    setPhaseState(next)
  }, [])

  useEffect(() => setBest(loadBest(BEST_KEY)), [])
  useEffect(() => () => window.clearTimeout(limit.current), [])

  const start = useCallback(() => {
    logged.current = false
    hold.current = null
    window.clearTimeout(limit.current)
    setTargets(makeRun())
    setIndex(0)
    setRounds([])
    setNote("")
    setIsNewBest(false)
    setStill(calm())
    setPhase("ready")
    setStage("playing")
    requestAnimationFrame(() => {
      frameRef.current?.scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" })
    })
  }, [setPhase])

  const settle = useCallback(
    (heldMs: number, over: boolean) => {
      const err = errorOf(target, heldMs)
      const points = over ? 0 : pointsFor(err)
      setRounds((r) => [...r, { target, held: heldMs, err, points }])
      setNote(over ? "over" : "")
      setPhase("reveal")
      playSfx(points >= 60 ? "/correct.wav" : points > 0 ? "/nb.wav" : "/incorrect.wav", 0.35)
    },
    [target, setPhase],
  )

  const begin = useCallback(
    (t0: number, source: Hold["source"], pointerId = -1) => {
      if (stage !== "playing" || phaseRef.current !== "ready" || hold.current || !target) return
      hold.current = { t0, source, pointerId }
      setNote("")
      setPhase("holding")
      // someone who never lets go: the round closes itself, far past any score
      window.clearTimeout(limit.current)
      limit.current = window.setTimeout(() => {
        if (!hold.current) return
        hold.current = null
        settle(limitMs(target), true)
      }, limitMs(target))
    },
    [stage, target, settle, setPhase],
  )

  const release = useCallback(
    (t1: number) => {
      const h = hold.current
      if (!h) return
      hold.current = null
      window.clearTimeout(limit.current)
      const held = t1 - h.t0
      if (held < MIN_HOLD_MS) {
        setNote("tap")
        setPhase("ready")
        return
      }
      settle(held, false)
    },
    [settle, setPhase],
  )

  // A hold that lost its ending (touch cancelled, tab hidden, window left)
  // cannot be timed, so the round is simply asked again.
  const cancel = useCallback(() => {
    if (!hold.current) return
    hold.current = null
    window.clearTimeout(limit.current)
    setNote("void")
    setPhase("ready")
  }, [setPhase])

  const advance = useCallback(() => {
    if (stage !== "playing" || phaseRef.current !== "reveal") return
    if (index + 1 < ROUNDS) {
      setIndex(index + 1)
      setNote("")
      setPhase("ready")
      return
    }
    if (logged.current) return
    logged.current = true
    const prev = loadBest(BEST_KEY)
    if (total > prev) {
      saveBest(BEST_KEY, total)
      setBest(total)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun("tick", total)
    setStage("results")
  }, [stage, index, total, setPhase])

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) cancel()
    }
    window.addEventListener("blur", cancel)
    document.addEventListener("visibilitychange", onHide)
    return () => {
      window.removeEventListener("blur", cancel)
      document.removeEventListener("visibilitychange", onHide)
    }
  }, [cancel])

  // Keyboard: the space bar holds; Enter or Space start, restart and move on.
  useEffect(() => {
    const isSpace = (e: KeyboardEvent) => e.key === " " || e.code === "Space"
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const space = isSpace(e)
      if (!space && e.key !== "Enter") return
      if ((e.target as HTMLElement | null)?.closest?.("a, button, input, select, textarea")) return
      if (stage !== "playing") {
        if (e.repeat) return
        e.preventDefault()
        start()
        return
      }
      if (space) e.preventDefault() // a held space bar must not scroll the page
      if (e.repeat) return
      if (phaseRef.current === "ready") {
        if (space) begin(stamp(e), "key")
      } else if (phaseRef.current === "reveal") {
        e.preventDefault()
        advance()
      }
    }
    const onUp = (e: KeyboardEvent) => {
      if (isSpace(e) && hold.current?.source === "key") release(stamp(e))
    }
    window.addEventListener("keydown", onDown)
    window.addEventListener("keyup", onUp)
    return () => {
      window.removeEventListener("keydown", onDown)
      window.removeEventListener("keyup", onUp)
    }
  }, [stage, start, begin, release, advance])

  // numbers, in the reader's own notation
  const num = (n: number, digits: number) => {
    try {
      return n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits })
    } catch {
      return n.toFixed(digits)
    }
  }
  const sec = (ms: number, digits = 2) => fill(p(C.sec), { n: num(ms / 1000, digits) })
  const pct = (x: number) => fill(p(C.pct), { n: num(Math.abs(x) * 100, 1) })
  const signed = (x: number) => (x < 0 ? "−" : "+") + pct(x)

  const last = rounds[rounds.length - 1]
  const holding = phase === "holding"
  const distraction = distractionAt(index)
  const muted = { color: "var(--text-muted)" }
  const display = { fontFamily: "var(--font-display)", color: "var(--ink)" }
  const small = "text-[11px] uppercase tracking-[0.2em] sm:text-[12px]"
  const keysHint = (txt: string) => (
    <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
      {txt}
    </div>
  )

  const errors = rounds.map((r) => r.err)
  const lean = leanOf(errors)
  const drift = pct(mean(errors))

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <div
        ref={frameRef}
        data-stage={stage}
        className="relative w-full scroll-mt-[96px] lg:scroll-mt-[136px]"
        style={{ minHeight: 560 }}
      >
        {/* The inky frame is its own layer so the wobble never touches the pad. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)",
            border: "1.5px solid var(--ink)",
            filter: "url(#ink-wobble)",
          }}
        />

        {stage === "intro" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-6 p-8 text-center">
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

        {stage === "playing" && (
          <div className="relative flex min-h-[560px] flex-col gap-[14px] p-[14px] sm:p-[18px]">
            <div
              data-hud
              className="flex items-baseline justify-between gap-[8px] whitespace-nowrap text-[11px] uppercase leading-[16px] tracking-[0.12em] sm:text-[12px] sm:tracking-[0.3em]"
              style={muted}
            >
              <span>
                {t("game.round")} {index + 1} / {ROUNDS}
              </span>
              <span>
                {t("game.score")} <strong style={{ color: "var(--ink)" }}>{total}</strong>
              </span>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="flex w-full max-w-[440px] flex-col gap-[14px]">
                <div className="flex flex-col items-center gap-[6px] text-center">
                  <span className={small} style={muted}>
                    {p(C.holdFor)}
                  </span>
                  <span className="text-[64px] leading-[0.95] sm:text-[76px]" style={display} data-ask={target}>
                    {fill(p(C.sec), { n: target })}
                  </span>
                </div>

                {phase !== "reveal" && (
                  <div
                    ref={padRef}
                    role="button"
                    tabIndex={0}
                    aria-label={fill(p(C.padLabel), { n: target })}
                    aria-pressed={holding}
                    data-pad
                    data-target={target}
                    data-phase={phase}
                    onPointerDown={(e) => {
                      if (e.pointerType === "mouse" && e.button !== 0) return
                      if (hold.current) return
                      e.preventDefault()
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId)
                      } catch {
                        /* capture is a nicety: without it the hold still ends on the pad */
                      }
                      begin(stamp(e.nativeEvent), "pointer", e.pointerId)
                    }}
                    onPointerUp={(e) => {
                      const h = hold.current
                      if (h?.source === "pointer" && h.pointerId === e.pointerId) release(stamp(e.nativeEvent))
                    }}
                    onPointerCancel={(e) => {
                      const h = hold.current
                      if (h?.source === "pointer" && h.pointerId === e.pointerId) cancel()
                    }}
                    onLostPointerCapture={(e) => {
                      // a normal release has already ended the hold by now
                      const h = hold.current
                      if (h?.source === "pointer" && h.pointerId === e.pointerId) cancel()
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    className={`${PANEL} relative flex w-full cursor-pointer select-none flex-col items-center justify-center gap-[10px] overflow-hidden text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4`}
                    style={{
                      touchAction: "none",
                      WebkitUserSelect: "none",
                      WebkitTouchCallout: "none",
                      WebkitTapHighlightColor: "transparent",
                      border: "1.5px solid var(--ink)",
                      outlineColor: "var(--ink)",
                      background: holding ? "var(--ink)" : "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)",
                      color: holding ? "var(--ink-inverse)" : "var(--ink)",
                    }}
                  >
                    <span
                      className="text-[28px] leading-none sm:text-[32px]"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {holding ? p(C.holding) : p(C.padIdle)}
                    </span>
                    {holding ? (
                      <span className={small} style={{ opacity: 0.75 }}>
                        {p(C.letGo)}
                      </span>
                    ) : (
                      <span className={`${small} hidden [@media(hover:hover)]:block`} style={{ opacity: 0.6 }}>
                        {p(C.padKeys)}
                      </span>
                    )}
                    {distraction !== "none" && (
                      <Distractor key={`${index}-${phase}`} kind={distraction} still={still} />
                    )}
                  </div>
                )}

                {phase === "reveal" && last && (
                  <div
                    data-reveal
                    data-target={last.target}
                    data-held={last.held.toFixed(1)}
                    data-error={(last.err * 100).toFixed(2)}
                    data-points={last.points}
                    className={`${PANEL} flex w-full flex-col justify-center gap-[14px] p-[14px] sm:p-[16px]`}
                    style={{ border: "1.5px solid var(--ink)" }}
                  >
                    {/* two ink bars on one scale: the hollow one is the target, the solid one is you */}
                    {(() => {
                      const scale = Math.max(last.target * 1000, last.held)
                      const want = ((last.target * 1000) / scale) * 100
                      const got = (last.held / scale) * 100
                      const row = "flex h-[22px] items-center"
                      return (
                        <div className="flex items-stretch gap-[10px]">
                          <div className={`flex flex-col gap-[10px] ${small}`} style={muted}>
                            <span className={row}>{p(C.target)}</span>
                            <span className={row}>{p(C.yours)}</span>
                          </div>
                          <div className="relative flex min-w-0 flex-1 flex-col gap-[10px]">
                            <div className={row}>
                              <div
                                className="h-[16px]"
                                style={{
                                  width: `${want}%`,
                                  border: "1.5px solid var(--ink)",
                                  background: "color-mix(in srgb, var(--ink) 12%, transparent)",
                                }}
                              />
                            </div>
                            <div className={row}>
                              <div className="h-[16px]" style={{ width: `${got}%`, background: "var(--ink)" }} />
                            </div>
                            <div
                              aria-hidden
                              className="absolute"
                              style={{ left: `${want}%`, top: -4, bottom: -4, borderLeft: `1.5px dashed ${RED}` }}
                            />
                          </div>
                          <div
                            className="flex flex-col gap-[10px] text-right text-[17px] tabular-nums sm:text-[19px]"
                            style={display}
                          >
                            <span className={`${row} justify-end`}>{sec(last.target * 1000)}</span>
                            <span className={`${row} justify-end`}>{sec(last.held)}</span>
                          </div>
                        </div>
                      )
                    })()}

                    <div className="flex items-baseline justify-center gap-[12px] text-center" aria-live="polite">
                      <span
                        className="text-[34px] leading-none sm:text-[40px]"
                        style={{
                          fontFamily: "var(--font-display)",
                          color: last.points >= 90 ? GREEN : last.points === 0 ? RED : "var(--ink)",
                        }}
                      >
                        {signed(last.err)}
                      </span>
                      <span className={small} style={muted}>
                        {Math.abs(last.err) <= FULL_WITHIN ? p(C.spot) : last.err < 0 ? p(C.early) : p(C.late)}
                        {" · "}+{last.points}
                      </span>
                    </div>

                    <div className="flex justify-center">
                      <button type="button" onClick={advance} className="btn-primary" data-next>
                        <span>{index + 1 >= ROUNDS ? t("game.results") : t("game.next")}</span>
                        <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
                          →
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <div
                  data-note={note}
                  aria-live="polite"
                  className="flex min-h-[20px] items-center justify-center text-center text-[13px] leading-tight sm:text-[14px]"
                  style={{ color: note ? RED : "var(--text-muted)" }}
                >
                  {note === "tap" && p(C.tap)}
                  {note === "void" && p(C.void)}
                  {note === "over" && p(C.over)}
                  {!note && phase === "reveal" && (
                    <span className={`${small} hidden [@media(hover:hover)]:block`}>{p(C.keysNext)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-[12px] px-[20px] py-[22px] text-center">
            <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
              {t("game.final")}
            </div>
            <div className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]" style={display} data-final={total}>
              {total}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={muted}>
              {t("game.outOf").replace("{n}", String(ROUNDS * ROUND_MAX))}{" "}
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <div
              className="text-[19px] leading-snug sm:text-[23px]"
              style={muted}
              data-lean={lean}
              data-avg={(mean(errors.map(Math.abs)) * 100).toFixed(2)}
            >
              {fill(p(C.avg), { n: pct(mean(errors.map(Math.abs))) })}
              <br />
              {lean === "even" ? p(C.even) : fill(p(lean === "fast" ? C.fast : C.slow), { n: drift })}
            </div>

            {/* every hold on one axis: early to the left of the line, late to the right */}
            <div className="flex w-full max-w-[380px] flex-col gap-[6px]" role="img" aria-label={p(C.chart)}>
              {[...rounds]
                .sort((a, b) => a.target - b.target)
                .map((r, i) => {
                  const reach = (Math.min(Math.abs(r.err), ZERO_AT) / ZERO_AT) * 50
                  return (
                    <div key={i} className="flex items-center gap-[10px] text-[13px] tabular-nums" style={muted}>
                      <span className="w-[44px] text-right">{fill(p(C.sec), { n: r.target })}</span>
                      <span
                        className="relative h-[10px] flex-1"
                        style={{ background: "color-mix(in srgb, var(--ink) 7%, transparent)" }}
                      >
                        <span
                          className="absolute inset-y-0"
                          style={{
                            width: `${Math.max(reach, 0.8)}%`,
                            background: r.points === 0 ? RED : "var(--ink)",
                            ...(r.err < 0 ? { right: "50%" } : { left: "50%" }),
                          }}
                        />
                        <span
                          className="absolute"
                          style={{ left: "50%", top: -3, bottom: -3, borderLeft: "1.5px solid var(--ink)" }}
                        />
                      </span>
                      <span className="w-[70px] text-left">{signed(r.err)}</span>
                    </div>
                  )
                })}
              <div className="text-[11px] leading-snug" style={muted}>
                {p(C.chart)}
              </div>
            </div>

            <button onClick={start} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
                ↻
              </span>
            </button>
            {keysHint(p(C.keysAgain))}
          </div>
        )}
      </div>
    </GameShell>
  )
}
