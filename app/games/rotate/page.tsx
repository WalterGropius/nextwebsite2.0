"use client"

// Rotate — is it the same shape, or its mirror image?
//
// Two ink shapes built from unit squares. The right one is the left one
// turned by some angle, or turned and flipped. Only chiral shapes are dealt,
// so the question always has one answer. A hit moves you up a level (more
// squares, free angles, a tilted original, a shorter clock); a miss or a
// timeout moves you back down. Fourteen rounds; points per hit by level plus
// a little for speed. After each answer a dashed copy of the right shape
// travels back onto the left one: it lands exactly, or it visibly does not.
// Shapes, chirality and dealing live in ./lib.ts.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { C, fill } from "./copy"
import {
  LEVELS,
  TOTAL_ROUNDS,
  dealSides,
  hitScore,
  homeAngle,
  makeRound,
  nextLevel,
  outline,
  type Round,
} from "./lib"

const SLUG = "rotate"
const BEST_KEY = "rotate.best"
const GHOST_DELAY_MS = 120
const GHOST_MS = 700 // the dashed copy travelling home
const HOLD_HIT_MS = 1500 // how long the answer stays up after a hit
const HOLD_MISS_MS = 2700 // and after a miss, when it is worth a longer look
const RESTART_GUARD_MS = 600 // the key or tap that ended a run doesn't also start the next
const PANEL_MIN_R = 2.3 // small shapes don't fill the whole panel
const PANEL_PAD = 0.55
const PANEL_GAP = 0.5
const STROKE = 2.5
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const INK = "var(--ink)"

type Pick = "same" | "mirrored"

interface Result {
  picked: Pick | null
  hit: boolean
  points: number
}

const within = (e: KeyboardEvent, selector: string) =>
  !!(e.target as HTMLElement | null)?.closest?.(selector)
const CONTROL = "a,button,summary,[role='button']" // a focused one keeps its own enter and space
const TYPING = "input,textarea,select,[contenteditable='true']"

const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

// Button pictograms: an L and the same L turned; an L and its mirror image.
const ICON_L = "M.5 .5h1v2h1v1h-2z"
const ICON_TURNED = "M7.5 1v1h-2v1h-1v-2z"
const ICON_FLIPPED = "M7.5 .5h-1v2h-1v1h2z"

export default function RotatePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState(1) // the level the next pair is dealt at
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [top, setTop] = useState(1)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  // Where the run stands, updated the moment it changes. State only catches
  // up at the next render, and the clock, the reveal timer, a key and a tap
  // can all land before that; each of them checks this first, so a round is
  // scored once and a run is finished (and logged) once.
  const phase = useRef<"idle" | "asking" | "shown" | "done">("idle")
  const finishedAt = useRef(0)
  const sides = useRef<boolean[]>([]) // which rounds of this run are mirrored
  const remaining = useRef(0)
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const ghostRef = useRef<SVGGElement | null>(null)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const start = useCallback(() => {
    if (phase.current === "asking" || phase.current === "shown") return
    if (performance.now() - finishedAt.current < RESTART_GUARD_MS) return
    phase.current = "asking"
    setScore(0)
    setHits(0)
    setTop(1)
    setIndex(0)
    setLevel(1)
    setIsNewBest(false)
    sides.current = dealSides()
    setRound(makeRound(1, Math.random, sides.current[0]))
    setResult(null)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      boardRef.current?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    })
  }, [])

  const finish = useCallback((finalScore: number) => {
    finishedAt.current = performance.now()
    const prev = loadBest(BEST_KEY)
    if (finalScore > prev) {
      saveBest(BEST_KEY, finalScore)
      setBest(finalScore)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun(SLUG, finalScore)
    setStage("results")
  }, [])

  const answer = useCallback(
    (picked: Pick | null) => {
      if (!round || phase.current !== "asking") return
      phase.current = "shown"
      const hit = picked === (round.mirrored ? "mirrored" : "same")
      const points = hit ? hitScore(round.level, remaining.current / LEVELS[round.level - 1].ms) : 0
      setResult({ picked, hit, points })
      setScore((s) => s + points)
      setLevel(nextLevel(round.level, hit))
      if (hit) {
        setHits((n) => n + 1)
        playSfx("/correct.wav", 0.4)
      } else playSfx(picked === null ? "/nb.wav" : "/incorrect.wav", 0.35)
    },
    [round],
  )

  const advance = useCallback(() => {
    if (!result || phase.current !== "shown") return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      phase.current = "done"
      finish(score)
      return
    }
    phase.current = "asking"
    setIndex(next)
    setTop((n) => Math.max(n, level))
    setRound(makeRound(level, Math.random, sides.current[next]))
    setResult(null)
  }, [result, index, level, score, finish])

  // Countdown. Running out of time counts as a miss.
  useEffect(() => {
    if (stage !== "playing" || !round || result) return
    const total = LEVELS[round.level - 1].ms
    remaining.current = total
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const left = Math.max(0, total - (now - t0))
      remaining.current = left
      if (barRef.current) barRef.current.style.transform = `scaleX(${left / total})`
      if (left <= 0) answer(null)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, round, result, answer])

  // The answer stays up for a moment, then the next pair is dealt.
  useEffect(() => {
    if (stage !== "playing" || !result) return
    const id = setTimeout(advance, result.hit ? HOLD_HIT_MS : HOLD_MISS_MS)
    return () => clearTimeout(id)
  }, [stage, result, advance])

  // Keyboard: left = same, right = mirrored; enter or space start, restart
  // or skip the reveal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || within(e, TYPING)) return
      if (stage === "playing" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        e.preventDefault()
        if (!e.repeat) answer(e.key === "ArrowLeft" ? "same" : "mirrored")
      } else if ((e.key === "Enter" || e.key === " ") && !within(e, CONTROL)) {
        if (stage === "playing") {
          if (result) {
            e.preventDefault()
            if (!e.repeat) advance()
          }
        } else {
          e.preventDefault()
          if (!e.repeat) start()
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, result, answer, advance, start])

  // Both shapes share one drawing, so they share one scale and one stroke.
  const geo = useMemo(() => {
    if (!round) return null
    const shape = outline(round.cells)
    const R = Math.max(shape.r, PANEL_MIN_R) + PANEL_PAD
    const x = R + PANEL_GAP / 2
    return { shape, R, xL: -x, xR: x, w: 4 * R + PANEL_GAP, h: 2 * R }
  }, [round])

  // The reveal: a dashed copy of the right shape goes home to the left one,
  // turning the short way. Under reduced motion it is simply shown there.
  useLayoutEffect(() => {
    const g = ghostRef.current
    if (!result || !round || !geo || !g) return
    const a0 = round.base + round.turn
    const a1 = homeAngle(round.base, round.turn)
    const flip = round.mirrored ? -1 : 1
    const put = (k: number) => {
      const x = geo.xR + (geo.xL - geo.xR) * k
      const a = a0 + (a1 - a0) * k
      g.setAttribute("transform", `translate(${x.toFixed(4)} 0) rotate(${a.toFixed(3)}) scale(${flip} 1)`)
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      put(1)
      return
    }
    put(0)
    const t0 = performance.now() + GHOST_DELAY_MS
    let raf = 0
    const tick = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / GHOST_MS))
      put(easeInOut(k))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [result, round, geo])

  // Sizes inside a round are in px, not rem: the site's root font grows with
  // the window's width, and a round has to fit the window's height.
  const pickButton = (kind: Pick) => {
    if (!round) return null
    const truth: Pick = round.mirrored ? "mirrored" : "same"
    const isAnswer = !!result && kind === truth
    const isPick = !!result && kind === result.picked
    const hint = (arrow: string) => (
      <span aria-hidden className="hidden text-[18px] sm:inline" style={{ color: "var(--text-muted)" }}>
        {arrow}
      </span>
    )
    return (
      <button
        type="button"
        data-pick={kind}
        // a pointer press doesn't take focus, so the arrows keep answering
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => answer(kind)}
        disabled={!!result}
        aria-label={p(kind === "same" ? C.sameAria : C.mirroredAria)}
        className="rot-pick flex min-h-[84px] flex-1 flex-col items-center justify-center gap-[7px] px-[10px] py-[10px] sm:min-h-[90px]"
        style={{
          background: "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)",
          border: "1.5px solid var(--ink)",
          color: INK,
          fontFamily: "var(--font-display)",
          outline: isAnswer ? `3px solid ${GREEN}` : isPick ? `3px dashed ${RED}` : undefined,
          outlineOffset: 3,
          opacity: result && !isAnswer && !isPick ? 0.6 : 1,
          transition: "opacity 0.2s",
          touchAction: "manipulation",
        }}
      >
        <svg aria-hidden viewBox="0 0 8 4" className="h-[28px] w-[56px] sm:h-[32px] sm:w-[64px]" fill="none" stroke="currentColor">
          <g strokeWidth={1.6} strokeLinejoin="round">
            <path d={ICON_L} vectorEffect="non-scaling-stroke" />
            <path d={kind === "same" ? ICON_TURNED : ICON_FLIPPED} vectorEffect="non-scaling-stroke" />
            {kind === "mirrored" && (
              <path d="M4 .1v3.8" strokeWidth={1} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            )}
          </g>
        </svg>
        <span className="flex items-baseline gap-[8px] text-[22px] leading-none sm:text-[26px]">
          {kind === "same" && hint("←")}
          {p(kind === "same" ? C.same : C.mirrored)}
          {kind === "mirrored" && hint("→")}
        </span>
      </button>
    )
  }

  const shapeStyle = {
    fill: "color-mix(in srgb, var(--ink) 10%, transparent)",
    stroke: INK,
    strokeWidth: STROKE,
    strokeLinejoin: "round",
    vectorEffect: "non-scaling-stroke",
  } as const

  const ghostColour = round?.mirrored ? RED : GREEN
  const shortTurn = round ? Math.min(round.turn, 360 - round.turn) : 0

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={boardRef}
        data-stage={stage}
        className="relative w-full scroll-mt-[96px] lg:scroll-mt-[140px]"
        style={{ minHeight: stage === "playing" ? undefined : 560 }}
      >
        {/* The inky frame is its own layer so the wobble never touches the shapes. */}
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
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-6 p-5 text-center sm:p-8">
            <p
              className="max-w-xl text-base sm:text-lg"
              style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
            >
              {p(C.intro)}
            </p>
            <button onClick={start} className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
            </button>
          </div>
        )}

        {stage === "playing" && round && geo && (
          <div className="relative flex flex-col gap-[9px] p-[10px] sm:gap-[12px] sm:p-[20px]">
            <div
              data-top
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase leading-[1.5] tracking-[0.12em] sm:text-[17px] sm:tracking-[0.26em]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>{p(C.level)} <strong style={{ color: INK }}>{round.level}</strong></span>
              <span>{t("game.score")} <strong style={{ color: INK }}>{score}</strong></span>
            </div>

            <div className="h-[6px] w-full" style={{ background: "color-mix(in srgb, var(--ink) 12%, transparent)" }}>
              <div
                key={index}
                ref={barRef}
                className="h-full w-full origin-left"
                style={{ background: result ? "transparent" : INK, transform: "scaleX(1)" }}
              />
            </div>

            <div className="flex items-center justify-center">
              <svg
                role="img"
                aria-label={p(C.stageAria)}
                data-pair={index}
                viewBox={`${-geo.w / 2} ${-geo.h / 2} ${geo.w} ${geo.h}`}
                className="w-full max-w-[620px]"
                style={{ overflow: "visible" }}
              >
                {[geo.xL, geo.xR].map((x) => (
                  <rect
                    key={x}
                    x={x - geo.R}
                    y={-geo.R}
                    width={2 * geo.R}
                    height={2 * geo.R}
                    fill="var(--surface-dark)"
                    stroke="color-mix(in srgb, var(--ink) 55%, transparent)"
                    strokeWidth={1.5}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <g key={index} className="rot-in">
                  <g transform={`translate(${geo.xL} 0) rotate(${round.base})`}>
                    <path data-shape="left" d={geo.shape.d} style={shapeStyle} />
                  </g>
                  <g transform={`translate(${geo.xR} 0) rotate(${round.base + round.turn}) scale(${round.mirrored ? -1 : 1} 1)`}>
                    <path data-shape="right" d={geo.shape.d} style={shapeStyle} />
                  </g>
                </g>
                {result && (
                  <g ref={ghostRef} style={{ pointerEvents: "none" }}>
                    <path
                      data-shape="ghost"
                      d={geo.shape.d}
                      style={{
                        fill: `color-mix(in srgb, ${ghostColour} 14%, transparent)`,
                        stroke: ghostColour,
                        strokeWidth: STROKE,
                        strokeLinejoin: "round",
                        strokeDasharray: "7 5",
                        vectorEffect: "non-scaling-stroke",
                      }}
                    />
                  </g>
                )}
              </svg>
            </div>

            <div className="mx-auto flex w-full max-w-[620px] gap-[12px]">
              {pickButton("same")}
              {pickButton("mirrored")}
            </div>

            <div className="flex min-h-[46px] flex-col items-center justify-center text-center sm:min-h-[64px]" aria-live="polite">
              {result && (
                <div className="rot-rise" data-verdict={result.hit ? "hit" : "miss"} data-truth={round.mirrored ? "mirrored" : "same"}>
                  <div
                    className="text-[20px] leading-[1.15] sm:text-[30px]"
                    style={{ fontFamily: "var(--font-display)", color: result.hit ? GREEN : RED }}
                  >
                    {result.hit ? p(C.right) : result.picked === null ? p(C.late) : p(C.wrong)}
                    {result.hit && (
                      <span style={{ color: "var(--text-muted)", fontSize: "0.7em" }}> +{result.points}</span>
                    )}
                  </div>
                  <div
                    className="text-[15px] leading-[1.25] sm:text-[20px]"
                    style={{ fontFamily: "var(--font-display)", color: "var(--text-muted)" }}
                  >
                    {round.mirrored ? p(C.wasMirrored) : fill(p(C.wasSame), { n: shortTurn })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-5 p-8 text-center">
            <div className="text-xs uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {t("game.final")}
            </div>
            <div
              data-final={score}
              className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ fontFamily: "var(--font-display)", color: INK }}
            >
              {score}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <div style={{ color: "var(--text-muted)" }}>
              {fill(p(C.hits), { n: hits, m: TOTAL_ROUNDS })}
              <br />
              {fill(p(C.top), { n: top })}
            </div>
            <button onClick={start} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
          </div>
        )}
      </div>
    </GameShell>
  )
}

const CSS = `
.rot-pick:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.rot-in{animation:rot-in .15s ease-out}
.rot-rise{animation:rot-rise .2s ease-out}
@keyframes rot-in{from{opacity:0}to{opacity:1}}
@keyframes rot-rise{from{transform:translateY(-6px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.rot-in,.rot-rise{animation:none}}
`
