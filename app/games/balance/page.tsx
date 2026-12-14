"use client"

// Balance — weigh a picture by eye.
//
// A square sheet holds a few flat ink shapes. One is loose: drag it to the
// spot where the centre of mass of the whole sheet lands on the sheet's
// centre, then set it. A shape weighs its area, and from round five its
// tone too: a grey weighs proportionally less. The miss is how far the
// centre of mass ends up from the centre, in % of the sheet's width. Half
// a per cent is full marks, twelve is nothing, and the session score is
// the average of eight rounds. The sums live in ./lib.ts.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { logRun } from "@/lib/trainer"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { C, fill } from "./copy"
import {
  CENTRE,
  DRAG_EDGE,
  TONE_ROUND,
  TOTAL_ROUNDS,
  clampTo,
  corners,
  makePuzzle,
  reach,
  room,
  scoreOf,
  weigh,
  type Pt,
  type Puzzle,
  type Shape,
} from "./lib"

const ROUND_MS = 15000
const KEY_GUARD_MS = 350 // a held or doubled enter never skips a step
const BEST_KEY = "balance.best"
const A4_MM = 210
const GREEN = "#3a9d4e"
const AMBER = "#c08a2c"
const RED = "var(--vermilion, #ee4a44)"
const INK = "var(--ink)"
const PAPER = "var(--surface-dark)"

interface Result {
  at: Pt // where the loose shape was set
  com: Pt // where the centre of mass landed
  miss: number // % of the sheet's width
  score: number
  timedOut: boolean
}

// 0 dead centre … 4 tipped over
const tierOf = (miss: number) => (miss <= 1 ? 0 : miss <= 2.5 ? 1 : miss <= 5 ? 2 : miss <= 9 ? 3 : 4)
const tierColor = (tier: number) => (tier <= 1 ? GREEN : tier === 2 ? AMBER : RED)
const VERDICTS = [C.verdict0, C.verdict1, C.verdict2, C.verdict3, C.verdict4]

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const sessionScore = (done: Result[]) => Math.round(mean(done.map((r) => r.score)))

// Tone is weight, so a grey is the ink thinned towards the paper by exactly
// that much. Opaque, so the loose shape still reads when it crosses another.
const inkAt = (tone: number) =>
  tone >= 1 ? INK : `color-mix(in srgb, ${INK} ${Math.round(tone * 100)}%, ${PAPER})`

function playSfx(path: string, volume = 0.5) {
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

export default function BalancePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)
  // cs and fr write 2,4 % where en writes 2.4%
  const comma = lang === "cs" || lang === "fr"
  const num = (n: number, digits = 1) => (comma ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits))
  const pct = (n: number) => `${num(n)}${comma ? "\u202f%" : "%"}`

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [pos, setPos] = useState<Pt>(CENTRE)
  const [result, setResult] = useState<Result | null>(null)
  const [done, setDone] = useState<Result[]>([])
  const [dragging, setDragging] = useState(false)
  const [moved, setMoved] = useState(false)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const posRef = useRef<Pt>(CENTRE)
  const resultRef = useRef<Result | null>(null)
  const drag = useRef<{ id: number; x: number; y: number; from: Pt; k: number } | null>(null)
  const stepAt = useRef(0) // when the round was dealt, then when it was set
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => setBest(loadBest()), [])

  // where the loose shape's centroid may go without leaving the sheet
  const box = useMemo(() => (puzzle ? room(puzzle.loose, DRAG_EDGE) : null), [puzzle])
  const tones = !!puzzle && [...puzzle.fixed, puzzle.loose].some((s) => s.tone < 1)

  const deal = useCallback((i: number) => {
    const next = makePuzzle(i)
    posRef.current = { x: next.loose.x, y: next.loose.y }
    resultRef.current = null
    drag.current = null
    stepAt.current = performance.now()
    setIndex(i)
    setPuzzle(next)
    setPos(posRef.current)
    setResult(null)
    setDragging(false)
    setMoved(false)
  }, [])

  const start = useCallback(() => {
    setDone([])
    setIsNewBest(false)
    deal(0)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      boardRef.current?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    })
  }, [deal])

  const move = useCallback(
    (to: Pt) => {
      if (!box || resultRef.current) return
      const next = clampTo(to, box)
      posRef.current = next
      setPos(next)
      setMoved(true)
    },
    [box],
  )

  // The deliberate step: weigh the sheet as it stands.
  const commit = useCallback(
    (timedOut: boolean) => {
      if (!puzzle || resultRef.current) return
      const at = posRef.current
      const { com, miss } = weigh(puzzle, at)
      const r: Result = { at, com, miss, score: scoreOf(miss), timedOut }
      resultRef.current = r
      drag.current = null
      stepAt.current = performance.now()
      setDragging(false)
      setResult(r)
      setDone((d) => [...d, r])
      if (miss <= 0.5) playSfx("/wow.wav", 0.35)
      else if (miss <= 2.5) playSfx("/correct.wav", 0.4)
      else if (miss > 9) playSfx("/incorrect.wav", 0.35)
    },
    [puzzle],
  )

  const advance = useCallback(() => {
    if (!result) return
    if (index + 1 >= TOTAL_ROUNDS) {
      const score = sessionScore(done)
      const prev = loadBest()
      if (score > prev) {
        saveBest(score)
        setBest(score)
        setIsNewBest(prev > 0)
      } else setBest(prev)
      logRun("balance", score)
      setStage("results")
      return
    }
    deal(index + 1)
  }, [result, index, done, deal])

  // Countdown. At zero the shape is set wherever it happens to be.
  useEffect(() => {
    if (stage !== "playing" || !puzzle || result) return
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const left = Math.max(0, ROUND_MS - (now - t0))
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${left / ROUND_MS})`
        barRef.current.style.background = left < ROUND_MS / 4 ? RED : INK
      }
      if (left <= 0) commit(true)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, puzzle, result, commit])

  // Keyboard: arrows nudge (shift for bigger steps); Enter/Space start,
  // set, move on and restart.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.("input, textarea, select")) return
      if (stage === "playing" && !result && e.key.startsWith("Arrow")) {
        e.preventDefault()
        const step = e.shiftKey ? 5 : 1
        const at = posRef.current
        if (e.key === "ArrowLeft") move({ x: at.x - step, y: at.y })
        else if (e.key === "ArrowRight") move({ x: at.x + step, y: at.y })
        else if (e.key === "ArrowUp") move({ x: at.x, y: at.y - step })
        else if (e.key === "ArrowDown") move({ x: at.x, y: at.y + step })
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
  }, [stage, result, move, commit, advance, start])

  // Dragging is relative: the shape moves by as much as the pointer does,
  // from wherever on the sheet the pointer went down. Nothing jumps, and
  // on a phone the finger doesn't have to sit on the shape it is placing.
  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!puzzle || resultRef.current || drag.current) return
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.preventDefault()
    const svg = e.currentTarget
    try {
      svg.setPointerCapture(e.pointerId)
    } catch {
      /* no-op */
    }
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: posRef.current,
      k: 100 / svg.getBoundingClientRect().width,
    }
    setDragging(true)
  }

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    move({ x: d.from.x + (e.clientX - d.x) * d.k, y: d.from.y + (e.clientY - d.y) * d.k })
  }

  const onPointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    setDragging(false)
  }

  const tier = result ? tierOf(result.miss) : 0
  const lastRound = index + 1 >= TOTAL_ROUNDS
  const avgMiss = mean(done.map((r) => r.miss))
  const mm = (avgMiss / 100) * A4_MM

  const keysHint = (text: string) => (
    <div
      className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block"
      style={{ color: "var(--text-muted)" }}
    >
      {text}
    </div>
  )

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

        {stage === "playing" && puzzle && (
          <div className="relative flex min-h-[520px] flex-col gap-[12px] p-[12px] sm:p-[20px]">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-[13px] sm:tracking-[0.3em]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>
                {t("game.score")}{" "}
                <strong style={{ color: "var(--ink)" }}>{done.length ? sessionScore(done) : "–"}</strong>
              </span>
            </div>

            <div className="h-[6px] w-full" style={{ background: "color-mix(in srgb, var(--ink) 12%, transparent)" }}>
              <div
                key={index}
                ref={barRef}
                className="h-full w-full origin-left"
                style={{ background: result ? "transparent" : "var(--ink)", transform: "scaleX(1)" }}
              />
            </div>

            <div className="bal-main">
              <div className="bal-sheet" style={{ border: "1.5px solid var(--ink)" }}>
                <svg
                  viewBox="0 0 100 100"
                  role="img"
                  aria-label={p(C.sheet)}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerEnd}
                  onPointerCancel={onPointerEnd}
                  onLostPointerCapture={onPointerEnd}
                  className="block h-full w-full select-none"
                  style={{
                    background: PAPER,
                    touchAction: "none",
                    WebkitTouchCallout: "none",
                    cursor: result ? "default" : dragging ? "grabbing" : "grab",
                  }}
                >
                  <g key={index} className="bal-in">
                    {puzzle.fixed.map((s, i) => (
                      <Outline key={i} s={s} style={fillOf(s)} />
                    ))}

                    {/* the loose one: its own tone, ringed in red */}
                    <Outline s={puzzle.loose} at={pos} style={fillOf(puzzle.loose)} />
                    <Outline
                      s={puzzle.loose}
                      at={pos}
                      grow={1.8}
                      className={moved || result ? undefined : "bal-march"}
                      style={{ fill: "none", stroke: RED, strokeWidth: 2, strokeDasharray: "5 4" }}
                    />
                  </g>

                  {result && (
                    <g className="bal-in" style={{ pointerEvents: "none" }}>
                      {/* where it belonged */}
                      <Outline
                        s={puzzle.loose}
                        at={puzzle.answer}
                        style={{
                          fill: GREEN,
                          fillOpacity: 0.14,
                          stroke: GREEN,
                          strokeWidth: 2,
                          strokeDasharray: "6 4",
                        }}
                      />
                      {/* the sheet's centre, the miss, and where the weight really sits;
                          each drawn over a paper-coloured edge so it shows on ink too */}
                      {[5.5, 2].map((w, i) => (
                        <path
                          key={`c${i}`}
                          d={`M${CENTRE.x - 4} ${CENTRE.y}H${CENTRE.x + 4}M${CENTRE.x} ${CENTRE.y - 4}V${CENTRE.y + 4}`}
                          vectorEffect="non-scaling-stroke"
                          style={{ fill: "none", stroke: i ? INK : PAPER, strokeWidth: w }}
                        />
                      ))}
                      {[5, 1.5].map((w, i) => (
                        <line
                          key={`m${i}`}
                          x1={CENTRE.x}
                          y1={CENTRE.y}
                          x2={result.com.x}
                          y2={result.com.y}
                          vectorEffect="non-scaling-stroke"
                          style={{ stroke: i ? RED : PAPER, strokeWidth: w }}
                        />
                      ))}
                      {[5.5, 2.2].map((w, i) => (
                        <circle
                          key={`r${i}`}
                          cx={result.com.x}
                          cy={result.com.y}
                          r={2}
                          vectorEffect="non-scaling-stroke"
                          style={{ fill: "none", stroke: i ? RED : PAPER, strokeWidth: w }}
                        />
                      ))}
                    </g>
                  )}
                </svg>
              </div>

              <div className="bal-panel">
                {result ? (
                  <>
                    <div>
                      <div className="bal-miss" style={{ fontFamily: "var(--font-display)", color: tierColor(tier) }}>
                        {pct(result.miss)}
                      </div>
                      <div className="bal-caption" style={{ color: "var(--text-muted)" }}>
                        {p(result.timedOut ? C.timeUp : C.from)} · {p(VERDICTS[tier])} ·{" "}
                        <strong style={{ color: "var(--ink)" }}>+{result.score}</strong>
                      </div>
                    </div>
                    <div className="bal-legend" style={{ color: "var(--text-muted)" }}>
                      <Legend glyph="cross" label={p(C.legendCentre)} />
                      <Legend glyph="ring" label={p(C.legendMass)} />
                      <Legend glyph="ghost" label={p(C.legendGhost)} />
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
                      className="bal-hint"
                      style={{
                        fontFamily: "var(--font-display)",
                        color: tones && index === TONE_ROUND ? "var(--ink)" : "var(--text-muted)",
                      }}
                    >
                      {tones ? p(index === TONE_ROUND ? C.toneNew : C.tone) : p(C.hint)}
                    </p>
                    <button type="button" onClick={() => commit(false)} className="btn-primary">
                      <span>{p(C.set)}</span>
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
              {p(C.avgMiss)}
            </div>
            <div
              className="whitespace-nowrap text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
            >
              {pct(avgMiss)}
            </div>
            <div className="max-w-md" style={{ color: "var(--text-muted)" }}>
              {fill(p(C.summary), { v: p(VERDICTS[tierOf(avgMiss)]), mm: num(mm, mm < 2 ? 1 : 0) })}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {t("game.score")} <strong style={{ color: "var(--ink)" }}>{sessionScore(done)}</strong> ·{" "}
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
          ? `${pct(result.miss)} ${p(C.from)}. ${p(VERDICTS[tier])}. +${result.score}`
          : ""}
      </p>
    </GameShell>
  )
}

// --- drawing --------------------------------------------------------

// A flat fill. The paper-coloured edge is painted under the fill, so it
// costs the shape no area and only shows where two shapes cross.
const fillOf = (s: Shape): React.CSSProperties => ({
  fill: inkAt(s.tone),
  stroke: PAPER,
  strokeWidth: 1.5,
  paintOrder: "stroke",
})

// The shape's outline at `at`, with every edge pushed out by `grow`.
function Outline({
  s,
  at = s,
  grow = 0,
  style,
  className,
}: {
  s: Shape
  at?: Pt
  grow?: number
  style?: React.CSSProperties
  className?: string
}) {
  if (s.kind === "circle") {
    return (
      <circle
        cx={at.x}
        cy={at.y}
        r={reach(s) + grow}
        vectorEffect="non-scaling-stroke"
        className={className}
        style={style}
      />
    )
  }
  const points = corners(s, grow)
    .map((c) => `${(at.x + c.x).toFixed(3)},${(at.y + c.y).toFixed(3)}`)
    .join(" ")
  return <polygon points={points} vectorEffect="non-scaling-stroke" className={className} style={style} />
}

function Legend({ glyph, label }: { glyph: "cross" | "ring" | "ghost"; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <svg viewBox="0 0 14 14" width={14} height={14} aria-hidden className="shrink-0">
        {glyph === "cross" && <path d="M1 7H13M7 1V13" style={{ fill: "none", stroke: INK, strokeWidth: 1.5 }} />}
        {glyph === "ring" && <circle cx={7} cy={7} r={4.5} style={{ fill: "none", stroke: RED, strokeWidth: 2 }} />}
        {glyph === "ghost" && (
          <rect
            x={1.5}
            y={1.5}
            width={11}
            height={11}
            style={{ fill: GREEN, fillOpacity: 0.14, stroke: GREEN, strokeWidth: 1.5, strokeDasharray: "3 2" }}
          />
        )}
      </svg>
      {label}
    </span>
  )
}

// The sheet takes the width it is given, but never more than the screen
// has height for, so the sheet, the read-out and the button stay in view
// together. From 1024px up the read-out moves beside the sheet.
const CSS = `
.bal-main{display:flex;flex-direction:column;align-items:center;gap:12px}
.bal-sheet{flex:none;aspect-ratio:1/1;width:min(100%,max(220px,100vh - 400px));width:min(100%,max(220px,100dvh - 400px))}
.bal-panel{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;min-height:196px;text-align:center}
.bal-hint{margin:0;max-width:22em;font-size:17px;line-height:1.3}
.bal-miss{font-size:44px;line-height:.9;white-space:nowrap}
.bal-caption{margin-top:4px;font-size:12px;letter-spacing:.2em;text-transform:uppercase}
.bal-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:12px}
@media (min-width:1024px){
.bal-main{display:grid;grid-template-columns:auto minmax(0,440px);justify-content:center;align-items:center;gap:48px}
.bal-sheet{width:min(640px,max(320px,100vh - 250px));width:min(640px,max(320px,100dvh - 250px))}
.bal-panel{align-items:flex-start;gap:18px;min-height:0;text-align:left}
.bal-hint{font-size:24px}
.bal-miss{font-size:84px}
.bal-caption{margin-top:8px;font-size:14px}
.bal-legend{flex-direction:column;justify-content:flex-start;gap:6px;font-size:16px}
}
@keyframes bal-in{from{opacity:0}}
@keyframes bal-march{to{stroke-dashoffset:-9}}
.bal-in{animation:bal-in .25s ease-out both}
.bal-march{animation:bal-march .9s linear infinite}
@media (prefers-reduced-motion:reduce){.bal-in,.bal-march{animation:none}}
`
