"use client"

// Divide — cut a line where the fraction says.
//
// The making side of /games/proportion: there you read a ratio off a
// picture, here you set one. A line lies on a plain sheet with a dot by one
// end and a red mark on it. Slide the mark to the asked share of the length
// (a third, two fifths, the golden section), measured from that end, and cut.
// The reveal shows the true cut beside yours and the gap in % of the length.
//
// A round is worth 100 points for a perfect cut down to nothing at 10% off,
// a tenth more per level; ten rounds are summed. A cut within 3% moves a
// level up, one past 7% a level down. Levels bring first harder fractions,
// then a vertical and a tilted line, then a clock. The line's length and
// place on the sheet change every round and the sheet is its own opaque
// panel, so nothing on the page works as a ruler. The sums live in ./lib.ts.

import { useCallback, useEffect, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { C, fill } from "./copy"
import {
  SHEET,
  TOTAL_ROUNDS,
  clamp01,
  errorOf,
  makeRound,
  nextLevel,
  pointAt,
  project,
  scoreOf,
  type Pt,
  type Round,
} from "./lib"

const KEY_GUARD_MS = 350 // a held or doubled enter never skips a step
const TAP_SLOP = 6 // px a finger may wander and still count as a tap
// One arrow press moves the mark a fixed distance on the sheet, not a share
// of the line, so counting presses doesn't measure it out.
const NUDGE = 0.3
const NUDGE_BIG = 1.5 // with shift
const BEST_KEY = "divide.best"
const RULER_MM = 300
const DOT_OUT = 4.5 // the dot sits this far beyond the end it marks
const GREEN = "#3a9d4e"
const AMBER = "#c08a2c"
const RED = "var(--vermilion, #ee4a44)"
const INK = "var(--ink)"
const PAPER = "var(--surface-dark)"

interface Result {
  at: number // where the cut was made, 0…1 from the dot
  err: number // % of the line's length
  points: number
  timedOut: boolean
}

// 0 dead on … 4 way off
const tierOf = (err: number) => (err <= 1 ? 0 : err <= 2.5 ? 1 : err <= 5 ? 2 : err <= 10 ? 3 : 4)
const tierColor = (tier: number) => (tier <= 1 ? GREEN : tier === 2 ? AMBER : RED)
const VERDICTS = [C.verdict0, C.verdict1, C.verdict2, C.verdict3, C.verdict4]

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const totalOf = (done: Result[]) => done.reduce((sum, r) => sum + r.points, 0)

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

export default function DividePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)
  // cs and fr write 2,4 % where en writes 2.4%
  const comma = lang === "cs" || lang === "fr"
  const num = (n: number, digits = 1) => (comma ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits))
  const pct = (n: number) => `${num(n)}${comma ? " %" : "%"}`

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState(0)
  const [round, setRound] = useState<Round | null>(null)
  const [cut, setCut] = useState(0.5)
  const [result, setResult] = useState<Result | null>(null)
  const [done, setDone] = useState<Result[]>([])
  const [dragging, setDragging] = useState(false)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const cutRef = useRef(0.5)
  const resultRef = useRef<Result | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; from: number; k: number; direct: boolean; moved: boolean } | null>(
    null,
  )
  const stepAt = useRef(0) // when the round was dealt, then when it was cut
  const finished = useRef(false)
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const deal = useCallback((i: number, lvl: number, prev: Round | null) => {
    const next = makeRound(lvl, prev?.target ?? null)
    cutRef.current = next.start
    resultRef.current = null
    drag.current = null
    stepAt.current = performance.now()
    setIndex(i)
    setRound(next)
    setCut(next.start)
    setResult(null)
    setDragging(false)
  }, [])

  const start = useCallback(() => {
    finished.current = false
    setDone([])
    setLevel(0)
    setIsNewBest(false)
    deal(0, 0, null)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      boardRef.current?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    })
  }, [deal])

  const place = useCallback((to: number) => {
    if (resultRef.current) return
    const next = clamp01(to)
    cutRef.current = next
    setCut(next)
  }, [])

  // The deliberate step: the cut is made where the mark stands.
  const commit = useCallback(
    (timedOut: boolean) => {
      if (!round || resultRef.current) return
      const at = cutRef.current
      const err = errorOf(round, at)
      const r: Result = { at, err, points: scoreOf(err, round.level), timedOut }
      resultRef.current = r
      drag.current = null
      stepAt.current = performance.now()
      setDragging(false)
      setResult(r)
      setDone((d) => [...d, r])
      setLevel(nextLevel(round.level, err))
      if (err <= 0.5) playSfx("/wow.wav", 0.35)
      else if (err <= 2.5) playSfx("/correct.wav", 0.4)
      else if (err > 10) playSfx("/incorrect.wav", 0.35)
      else playSfx("/nb.wav", 0.3)
    },
    [round],
  )

  const finish = useCallback((score: number) => {
    if (finished.current) return
    finished.current = true
    logRun("divide", score)
    const prev = loadBest(BEST_KEY)
    if (score > prev) {
      saveBest(BEST_KEY, score)
      setBest(score)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    setStage("results")
  }, [])

  const advance = useCallback(() => {
    if (!result) return
    if (index + 1 >= TOTAL_ROUNDS) finish(totalOf(done))
    else deal(index + 1, level, round)
  }, [result, index, level, round, done, finish, deal])

  // Countdown, on the levels that have one. At zero the cut is made
  // wherever the mark happens to be.
  useEffect(() => {
    if (stage !== "playing" || !round || result || !round.ms) return
    const limit = round.ms
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const left = Math.max(0, limit - (now - t0))
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${left / limit})`
        barRef.current.style.background = left < limit / 4 ? RED : INK
      }
      if (left <= 0) commit(true)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, round, result, commit])

  // Keyboard: an arrow slides the mark the way it points along the line
  // (shift for bigger steps); Enter/Space start, cut, move on and restart.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.("input, textarea, select")) return
      const k = KEYS[e.key]
      if (k) {
        if (stage !== "playing" || !round || result) return
        e.preventDefault()
        const along = k[0] * round.dir.x + k[1] * round.dir.y
        if (Math.abs(along) < 0.25) return
        place(cutRef.current + (Math.sign(along) * (e.shiftKey ? NUDGE_BIG : NUDGE)) / round.length)
        return
      }
      if (e.key !== "Enter" && e.key !== " ") return
      // a focused link or button keeps its own enter and space
      if (el?.closest?.("a, button")) return
      e.preventDefault()
      if (e.repeat) return
      if (stage !== "playing") start()
      else if (performance.now() - stepAt.current < KEY_GUARD_MS) return
      else if (result) advance()
      else commit(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, round, result, place, commit, advance, start])

  // Pointer. A mouse puts the mark under the cursor and drags it from
  // there. A finger or pen can tap the line to do the same, but a drag is
  // relative: the mark moves by as much as the finger does along the line,
  // from wherever on the sheet it went down, so the hand never covers it.
  const toSheet = (svg: SVGSVGElement, e: React.PointerEvent): Pt => {
    const box = svg.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) / box.width) * SHEET,
      y: ((e.clientY - box.top) / box.height) * SHEET,
    }
  }

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!round || resultRef.current || drag.current) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.preventDefault()
    const svg = e.currentTarget
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      /* no-op */
    }
    const direct = e.pointerType === "mouse"
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: cutRef.current,
      k: SHEET / svg.getBoundingClientRect().width,
      direct,
      moved: false,
    }
    if (direct) place(project(round, toSheet(svg, e)))
    setDragging(true)
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!round || !d || d.id !== e.pointerId) return
    if (d.direct) {
      place(project(round, toSheet(e.currentTarget, e)))
      return
    }
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved) {
      if (Math.hypot(dx, dy) < TAP_SLOP) return
      // the drag starts here, so the mark doesn't jump by the slop
      d.moved = true
      d.x = e.clientX
      d.y = e.clientY
      return
    }
    place(d.from + ((dx * round.dir.x + dy * round.dir.y) * d.k) / round.length)
  }

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (round && !d.direct && !d.moved) place(project(round, toSheet(e.currentTarget, e)))
    drag.current = null
    setDragging(false)
  }

  const onPointerLost = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    setDragging(false)
  }

  const tier = result ? tierOf(result.err) : 0
  const lastRound = index + 1 >= TOTAL_ROUNDS
  const avgErr = mean(done.map((r) => r.err))
  const mm = (avgErr / 100) * RULER_MM
  const timedNow = !!round && round.ms > 0

  const targetText = round ? (round.target.kind === "frac" ? `${round.target.n}/${round.target.d}` : p(C.golden)) : ""
  const targetNote = round
    ? p(round.target.kind === "frac" ? C.fromDot : round.target.kind === "long" ? C.goldenLong : C.goldenShort)
    : ""

  const keysHint = (text: string) => (
    <div
      className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block"
      style={{ color: "var(--text-muted)" }}
    >
      {text}
    </div>
  )

  // --- the drawing ---------------------------------------------------

  // a tick across the line at `at`, reaching `half` to either side;
  // (x1, y1) is always its upper end, or its left one on a vertical line
  const tick = (r: Round, at: number, half: number) => {
    const c = pointAt(r, at)
    let nx = -r.dir.y
    let ny = r.dir.x
    if (ny < -1e-6 || (Math.abs(ny) <= 1e-6 && nx < 0)) {
      nx = -nx
      ny = -ny
    }
    return { x1: c.x - nx * half, y1: c.y - ny * half, x2: c.x + nx * half, y2: c.y + ny * half }
  }

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={boardRef}
        className="relative w-full scroll-mt-[96px] lg:scroll-mt-[140px]"
        style={{ minHeight: 520 }}
      >
        {/* The inky frame is its own layer so the wobble never touches the sheet. */}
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
          <div className="relative flex min-h-[520px] flex-col items-center justify-center gap-6 p-5 text-center sm:p-8">
            <p
              className="max-w-lg text-base sm:text-lg"
              style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
            >
              {p(C.intro)}
            </p>
            <button onClick={start} className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
            </button>
            {keysHint(p(C.keys))}
            <div
              className="hidden max-w-xs text-[13px] [@media(hover:none)]:block"
              style={{ color: "var(--text-muted)" }}
            >
              {p(C.touch)}
            </div>
          </div>
        )}

        {stage === "playing" && round && (
          <div className="relative flex min-h-[520px] flex-col gap-[12px] p-[12px] sm:p-[20px]">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-[13px] sm:tracking-[0.3em]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>{p(C.level)} <strong style={{ color: "var(--ink)" }}>{round.level + 1}</strong></span>
              <span>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{totalOf(done)}</strong></span>
            </div>

            {/* the clock: an empty track until a level has a time limit */}
            <div className="h-[6px] w-full" style={{ background: "color-mix(in srgb, var(--ink) 12%, transparent)" }}>
              <div
                key={index}
                ref={barRef}
                className="h-full w-full origin-left"
                style={{ background: timedNow && !result ? "var(--ink)" : "transparent", transform: "scaleX(1)" }}
              />
            </div>

            <div className="dv-main">
              <div className="dv-ask">
                <div className="dv-label" style={{ color: "var(--text-muted)" }}>
                  {p(C.cutAt)}
                </div>
                <div
                  key={index}
                  className={`dv-target dv-in${round.target.kind === "frac" ? "" : " dv-words"}`}
                  style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
                >
                  {targetText}
                </div>
                <div className="dv-note" style={{ color: "var(--text-muted)" }}>
                  {targetNote}
                </div>
              </div>

              <div className="dv-sheet" style={{ border: "1.5px solid var(--ink)" }}>
                <svg
                  viewBox={`0 0 ${SHEET} ${SHEET}`}
                  role="img"
                  aria-label={p(C.sheet)}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerLost}
                  onLostPointerCapture={onPointerLost}
                  className="block h-full w-full select-none"
                  style={{
                    background: PAPER,
                    touchAction: "none",
                    WebkitTouchCallout: "none",
                    cursor: result ? "default" : dragging ? "grabbing" : "crosshair",
                  }}
                >
                  <g key={index} className="dv-in" style={{ pointerEvents: "none" }}>
                    {/* the line between two plain ends, and a dot just beyond the end it is measured from */}
                    <line
                      x1={round.from.x}
                      y1={round.from.y}
                      x2={round.to.x}
                      y2={round.to.y}
                      vectorEffect="non-scaling-stroke"
                      style={{ stroke: INK, strokeWidth: 2.4, strokeLinecap: "butt" }}
                    />
                    {[0, 1].map((end) => (
                      <line
                        key={end}
                        {...tick(round, end, 2.6)}
                        vectorEffect="non-scaling-stroke"
                        style={{ stroke: INK, strokeWidth: 2.4, strokeLinecap: "round" }}
                      />
                    ))}
                    <circle
                      cx={round.from.x - round.dir.x * DOT_OUT}
                      cy={round.from.y - round.dir.y * DOT_OUT}
                      r={1.5}
                      style={{ fill: INK }}
                    />

                    {result && (
                      <>
                        {/* the gap between the two cuts, then the true one */}
                        <line
                          x1={pointAt(round, result.at).x}
                          y1={pointAt(round, result.at).y}
                          x2={pointAt(round, round.target.at).x}
                          y2={pointAt(round, round.target.at).y}
                          vectorEffect="non-scaling-stroke"
                          style={{ stroke: tierColor(tier), strokeWidth: 9, strokeOpacity: 0.35 }}
                        />
                        <line
                          {...tick(round, round.target.at, 9)}
                          vectorEffect="non-scaling-stroke"
                          style={{ stroke: GREEN, strokeWidth: 2.4, strokeLinecap: "round" }}
                        />
                      </>
                    )}

                    {/* the mark: a red tick with a pin head, on a paper edge so it reads on the ink */}
                    {[6, 2.4].map((w, i) => (
                      <line
                        key={i}
                        {...tick(round, cut, 6.5)}
                        vectorEffect="non-scaling-stroke"
                        style={{ stroke: i ? RED : PAPER, strokeWidth: w, strokeLinecap: "round" }}
                      />
                    ))}
                    <circle
                      cx={tick(round, cut, 6.5).x1}
                      cy={tick(round, cut, 6.5).y1}
                      r={1.7}
                      vectorEffect="non-scaling-stroke"
                      style={{ fill: PAPER, stroke: RED, strokeWidth: 2.4 }}
                    />
                  </g>
                </svg>
              </div>

              <div className="dv-panel">
                {result ? (
                  <>
                    <div>
                      <div className="dv-miss" style={{ fontFamily: "var(--font-display)", color: tierColor(tier) }}>
                        {pct(result.err)}
                      </div>
                      <div className="dv-caption" style={{ color: "var(--text-muted)" }}>
                        {result.timedOut ? `${p(C.timeUp)} · ` : ""}
                        {p(VERDICTS[tier])} · <strong style={{ color: "var(--ink)" }}>+{result.points}</strong>
                      </div>
                    </div>
                    <div className="dv-legend" style={{ color: "var(--text-muted)" }}>
                      <Legend color={RED} label={`${p(C.legendYours)} ${pct(result.at * 100)}`} />
                      <Legend color={GREEN} label={`${p(C.legendTrue)} ${pct(round.target.at * 100)}`} />
                    </div>
                    <button type="button" onClick={advance} className="btn-primary">
                      <span>{lastRound ? t("game.results") : t("game.next")}</span>
                      <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
                    </button>
                    {keysHint(p(lastRound ? C.keysResults : C.keysNext))}
                  </>
                ) : (
                  <>
                    <p
                      className="dv-hint"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: timedNow ? "var(--ink)" : "var(--text-muted)",
                      }}
                    >
                      {p(timedNow ? C.timed : C.hint)}
                    </p>
                    <button type="button" onClick={() => commit(false)} className="btn-primary">
                      <span>{p(C.cut)}</span>
                      <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>✓</span>
                    </button>
                    {keysHint(p(C.keysPlay))}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[520px] flex-col items-center justify-center gap-5 p-5 text-center sm:p-8">
            <div className="text-xs uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {p(C.avgErr)}
            </div>
            <div
              className="whitespace-nowrap text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
            >
              {pct(avgErr)}
            </div>
            <div className="max-w-md" style={{ color: "var(--text-muted)" }}>
              {fill(p(C.summary), { v: p(VERDICTS[tierOf(avgErr)]), mm: num(mm, mm < 2 ? 1 : 0) })}
            </div>
            <div
              className="whitespace-nowrap text-[13px] uppercase tracking-[0.16em] sm:text-[16px] sm:tracking-[0.3em]"
              style={{ color: "var(--text-muted)" }}
            >
              {t("game.score")} <strong style={{ color: "var(--ink)" }}>{totalOf(done)}</strong> ·{" "}
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <button onClick={start} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {stage === "playing" && result
          ? `${pct(result.err)} ${p(C.off)}. ${p(VERDICTS[tier])}. +${result.points}`
          : ""}
      </p>
    </GameShell>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <svg viewBox="0 0 14 14" width={14} height={14} aria-hidden className="shrink-0">
        <path d="M7 1.5V12.5" style={{ fill: "none", stroke: color, strokeWidth: 2.4, strokeLinecap: "round" }} />
      </svg>
      {label}
    </span>
  )
}

// The sheet takes the width it is given, but never more than the screen
// has height for, so the fraction, the sheet and the button stay in view
// together. From 1024px up the fraction and the read-out sit beside it.
const CSS = `
.dv-main{display:flex;flex-direction:column;align-items:center;gap:12px}
.dv-ask{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:78px;text-align:center}
.dv-label{font-size:11px;letter-spacing:.2em;text-transform:uppercase}
.dv-target{font-size:40px;line-height:1;white-space:nowrap}
.dv-target.dv-words{font-size:30px}
.dv-note{font-size:14px;line-height:1.25}
.dv-sheet{flex:none;aspect-ratio:1/1;width:min(100%,max(220px,100vh - 480px));width:min(100%,max(220px,100dvh - 480px))}
.dv-panel{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;min-height:176px;text-align:center}
.dv-hint{margin:0;max-width:22em;font-size:17px;line-height:1.3}
.dv-miss{font-size:44px;line-height:.9;white-space:nowrap}
.dv-caption{margin-top:4px;font-size:12px;letter-spacing:.2em;text-transform:uppercase}
.dv-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:12px}
@media (min-width:1024px){
.dv-main{display:grid;grid-template-columns:auto minmax(0,440px);grid-template-rows:auto auto;justify-content:center;align-items:center;column-gap:48px;row-gap:28px}
.dv-sheet{grid-column:1;grid-row:1 / span 2;width:min(640px,max(320px,100vh - 250px));width:min(640px,max(320px,100dvh - 250px))}
.dv-ask{grid-column:2;grid-row:1;align-self:end;align-items:flex-start;gap:8px;min-height:0;text-align:left}
.dv-panel{grid-column:2;grid-row:2;align-self:start;align-items:flex-start;justify-content:flex-start;gap:18px;min-height:330px;text-align:left}
.dv-label{font-size:13px;letter-spacing:.3em}
.dv-target{font-size:96px}
.dv-target.dv-words{font-size:56px}
.dv-note{font-size:20px}
.dv-hint{font-size:22px}
.dv-miss{font-size:72px}
.dv-caption{margin-top:8px;font-size:14px}
.dv-legend{flex-direction:column;justify-content:flex-start;gap:6px;font-size:16px}
}
@keyframes dv-in{from{opacity:0}}
.dv-in{animation:dv-in .25s ease-out both}
@media (prefers-reduced-motion:reduce){.dv-in{animation:none}}
`
