"use client"

// Parallel — on which side would they meet?
//
// Two ink lines on a round sheet, almost parallel. Followed far enough they
// cross, and the round is which end that happens towards: the judgement a
// painter makes when two edges of a table have to run to the same vanishing
// point. Tap that side of the sheet, one of the two arrows on its rim, or an
// arrow key that points that way.
//
// The angle between the lines starts at 6°, shrinks ×0.75 per hit down to
// 0.3°, and relaxes ×1.3 after a miss. The sheet is round so it has no
// straight edge to sight against, and the lines differ in length and are
// slid along each other so their ends can't simply be compared (./lib.ts).
//
// The reveal can't show a meeting point that is metres away, so it squeezes
// the picture along the lines until the point lands on the sheet: the same
// trick as sighting down a plank, and still the true geometry.

import { useCallback, useEffect, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { C, DIRS, fill } from "./copy"
import { ANGLE_START, R, TOTAL_ROUNDS, dirOf, ends, levelOf, makeRound, nextDelta, type Round } from "./lib"

const ROUND_MS = 6000
const REVEAL_MS = 1900
const SKIP_GUARD_MS = 400 // a doubled tap never skips the reveal it caused
const POINTS_PER_LEVEL = 10
const SPEED_BONUS = 5
const BEST_KEY = "parallel.best"
const V = 136 // half the drawing: the sheet plus room for the answer buttons
const TAB_AT = 120 // how far from the centre the two buttons sit
const MEET_AT = 84 // the squeezed meeting point is brought this close
const DEAD = 9 // a tap this near the middle line is no answer
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const INK = "var(--ink)"
const PAPER = "var(--surface-dark)"

interface Result {
  picked: 1 | -1 | null // null = timed out
  correct: boolean
  points: number
}

const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

const toDeg = (a: number) => (a * 180) / Math.PI

export default function ParallelPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)
  // cs and fr write 0,45° where en writes 0.45°
  const comma = lang === "cs" || lang === "fr"
  const num = (n: number, digits: number) => (comma ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits))
  const angle = (n: number) => `${num(n, n >= 1 ? 1 : 2)}°`

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [delta, setDelta] = useState(ANGLE_START)
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [finest, setFinest] = useState<number | null>(null)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const remaining = useRef(ROUND_MS)
  const answered = useRef(false) // a tap and a key in the same frame count once
  const answeredAt = useRef(0)
  const finished = useRef(false) // so does the end of a run
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const deal = useCallback((i: number, d: number) => {
    answered.current = false
    setIndex(i)
    setRound(makeRound(d))
    setResult(null)
  }, [])

  const start = useCallback(() => {
    finished.current = false
    setScore(0)
    setHits(0)
    setDelta(ANGLE_START)
    setFinest(null)
    setIsNewBest(false)
    deal(0, ANGLE_START)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      boardRef.current?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    })
  }, [deal])

  const finish = useCallback((finalScore: number) => {
    if (finished.current) return
    finished.current = true
    logRun("parallel", finalScore)
    const prev = loadBest(BEST_KEY)
    if (finalScore > prev) {
      saveBest(BEST_KEY, finalScore)
      setBest(finalScore)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    setStage("results")
  }, [])

  const answer = useCallback(
    (picked: 1 | -1 | null) => {
      if (!round || answered.current) return
      answered.current = true
      answeredAt.current = performance.now()
      const correct = picked === round.side
      const frac = Math.max(0, remaining.current / ROUND_MS)
      const points = correct ? POINTS_PER_LEVEL * levelOf(round.delta) + Math.round(SPEED_BONUS * frac) : 0
      setResult({ picked, correct, points })
      setScore((s) => s + points)
      setDelta(nextDelta(round.delta, correct))
      if (correct) {
        setHits((n) => n + 1)
        setFinest((f) => (f === null ? round.delta : Math.min(f, round.delta)))
        playSfx("/correct.wav", 0.4)
      } else {
        playSfx(picked === null ? "/nb.wav" : "/incorrect.wav", 0.35)
      }
    },
    [round],
  )

  const advance = useCallback(() => {
    // the ref is cleared by the next deal, so a stale call can't deal twice
    if (!result || !answered.current) return
    if (index + 1 >= TOTAL_ROUNDS) finish(score)
    else deal(index + 1, delta)
  }, [result, index, delta, score, finish, deal])

  // Countdown. Timeout counts as a miss.
  useEffect(() => {
    if (stage !== "playing" || !round || result) return
    remaining.current = ROUND_MS
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const left = Math.max(0, ROUND_MS - (now - t0))
      remaining.current = left
      if (barRef.current) barRef.current.style.transform = `scaleX(${left / ROUND_MS})`
      if (left <= 0) answer(null)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, round, result, answer])

  // The reveal stays long enough to watch the squeeze, then moves on.
  useEffect(() => {
    if (!result) return
    const id = setTimeout(advance, REVEAL_MS)
    return () => clearTimeout(id)
  }, [result, advance])

  // Keyboard: an arrow answers with the end it points towards (both pairs
  // work on a diagonal); Enter/Space start, restart or skip the reveal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.("input, textarea, select")) return
      const k = KEYS[e.key]
      if (k) {
        if (stage !== "playing" || !round || result) return
        e.preventDefault()
        const u = dirOf(round.theta)
        const d = k[0] * u.x + k[1] * u.y
        if (Math.abs(d) >= 0.25) answer(d > 0 ? 1 : -1)
        return
      }
      if (e.key !== "Enter" && e.key !== " ") return
      // a focused link or button keeps its own enter and space
      if (el?.closest?.("a, button")) return
      if (e.repeat) return
      if (stage === "playing") {
        if (result) {
          e.preventDefault()
          if (performance.now() - answeredAt.current > SKIP_GUARD_MS) advance()
        }
      } else {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, round, result, answer, advance, start])

  // A tap on the sheet answers with the half it landed in; during the
  // reveal it moves on, which is the touch screen's way to skip ahead.
  const onSheetClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!round) return
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 2 * V - V
    const y = ((e.clientY - box.top) / box.height) * 2 * V - V
    if (Math.hypot(x, y) > R) return
    if (result) {
      if (performance.now() - answeredAt.current > SKIP_GUARD_MS) advance()
      return
    }
    const u = dirOf(round.theta)
    const d = x * u.x + y * u.y
    if (Math.abs(d) >= DEAD) answer(d > 0 ? 1 : -1)
  }

  const level = round ? levelOf(round.delta) : 1

  // --- the drawing ---------------------------------------------------

  const u = round ? dirOf(round.theta) : { x: 1, y: 0 }
  const n = { x: -u.y, y: u.x }
  const thetaDeg = round ? toDeg(round.theta) : 0
  // how much the reveal has to squeeze along u for the crossing to fit
  const squeeze = round ? Math.max(1, round.along / MEET_AT) : 1
  const turn = `rotate(${thetaDeg.toFixed(3)}deg) scaleX(${(result ? 1 / squeeze : 1).toFixed(5)}) rotate(${(-thetaDeg).toFixed(3)}deg)`
  // the crossing, as it sits once squeezed
  const dot = round
    ? (() => {
        const along = (round.meet.x * u.x + round.meet.y * u.y) / squeeze
        const across = round.meet.x * n.x + round.meet.y * n.y
        return { x: u.x * along + n.x * across, y: u.y * along + n.y * across }
      })()
    : { x: 0, y: 0 }

  const tab = (side: 1 | -1) => {
    if (!round) return null
    const dx = u.x * side
    const dy = u.y * side
    const heading = toDeg(Math.atan2(dy, dx))
    const sector = ((Math.round(heading / 45) % 8) + 8) % 8
    const isAnswer = !!result && side === round.side
    const isPick = !!result && side === result.picked
    return (
      <button
        type="button"
        onClick={() => answer(side)}
        disabled={!!result}
        aria-label={fill(p(C.meetDir), { dir: p(DIRS[sector]) })}
        className="par-tab"
        style={{
          left: `${50 + ((dx * TAB_AT) / (2 * V)) * 100}%`,
          top: `${50 + ((dy * TAB_AT) / (2 * V)) * 100}%`,
          outline: isAnswer ? `3px solid ${GREEN}` : isPick ? `3px dashed ${RED}` : "none",
          outlineOffset: 3,
          opacity: result && !isAnswer && !isPick ? 0.45 : 1,
        }}
      >
        <svg
          aria-hidden
          viewBox="-12 -12 24 24"
          width={22}
          height={22}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: `rotate(${heading.toFixed(2)}deg)` }}
        >
          <path d="M-8 0H8M2.5 -5.5 8 0 2.5 5.5" />
        </svg>
      </button>
    )
  }

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={boardRef}
        className="relative min-h-[480px] w-full scroll-mt-[96px] sm:min-h-[560px] lg:scroll-mt-[140px]"
      >
        {/* The inky frame is its own layer so the wobble never touches the lines. */}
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
          <div className="relative flex min-h-[480px] flex-col items-center justify-center gap-6 p-5 text-center sm:min-h-[560px] sm:p-8">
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
            <div
              className="hidden max-w-md text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block"
              style={{ color: "var(--text-muted)" }}
            >
              {p(C.keys)}
            </div>
          </div>
        )}

        {stage === "playing" && round && (
          <div className="relative flex min-h-[480px] flex-col gap-[12px] p-[12px] sm:min-h-[560px] sm:p-[20px]">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-[13px] sm:tracking-[0.3em]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>{p(C.level)} <strong style={{ color: "var(--ink)" }}>{level}</strong></span>
              <span>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong></span>
            </div>

            <div className="h-[6px] w-full" style={{ background: "color-mix(in srgb, var(--ink) 12%, transparent)" }}>
              <div
                key={index}
                ref={barRef}
                className="h-full w-full origin-left"
                style={{ background: result ? "transparent" : "var(--ink)", transform: "scaleX(1)" }}
              />
            </div>

            <div className="flex flex-1 items-center justify-center">
              <div className="par-stage">
                <svg
                  viewBox={`${-V} ${-V} ${2 * V} ${2 * V}`}
                  role="img"
                  aria-label={p(C.sheet)}
                  onClick={onSheetClick}
                  className="block h-full w-full select-none"
                  style={{ touchAction: "manipulation", WebkitTapHighlightColor: "transparent" }}
                >
                  <defs>
                    <clipPath id="par-clip">
                      <circle r={R - 0.5} />
                    </clipPath>
                  </defs>
                  <circle
                    r={R}
                    vectorEffect="non-scaling-stroke"
                    style={{ fill: PAPER, stroke: INK, strokeWidth: 1.5, cursor: "pointer" }}
                  />
                  <g clipPath="url(#par-clip)" style={{ pointerEvents: "none" }}>
                    <g key={index} className="par-view" style={{ transform: turn }}>
                      {round.lines.map((s, i) => {
                        const [a, b] = ends(s)
                        // on the reveal each line runs on to where they cross
                        const from = round.side === 1 ? b : a
                        return (
                          <g key={i}>
                            {result && (
                              <line
                                x1={from.x}
                                y1={from.y}
                                x2={round.meet.x}
                                y2={round.meet.y}
                                vectorEffect="non-scaling-stroke"
                                style={{ stroke: GREEN, strokeWidth: 1.6, strokeDasharray: "5 4" }}
                              />
                            )}
                            <line
                              x1={a.x}
                              y1={a.y}
                              x2={b.x}
                              y2={b.y}
                              vectorEffect="non-scaling-stroke"
                              style={{ stroke: INK, strokeWidth: 2.4, strokeLinecap: "round" }}
                            />
                          </g>
                        )
                      })}
                    </g>
                    {result && (
                      <circle
                        cx={dot.x}
                        cy={dot.y}
                        r={3.2}
                        className="par-dot"
                        vectorEffect="non-scaling-stroke"
                        style={{ fill: GREEN, stroke: PAPER, strokeWidth: 1.5 }}
                      />
                    )}
                  </g>
                </svg>
                {tab(-1)}
                {tab(1)}
              </div>
            </div>

            <div className="par-says" style={{ fontFamily: "var(--font-display)" }}>
              {result ? (
                <>
                  <div className="par-verdict par-in" style={{ color: result.correct ? GREEN : RED }}>
                    {result.correct ? p(C.right) : result.picked === null ? p(C.late) : p(C.wrong)}{" "}
                    <span className="par-detail" style={{ color: "var(--text-muted)" }}>
                      {result.correct ? `+${result.points} · ` : ""}
                      {p(C.angle)} {angle(round.delta)} → {angle(delta)}
                    </span>
                  </div>
                  <div className="par-note par-in" style={{ color: "var(--text-muted)" }}>
                    {fill(p(C.squeezed), { k: num(squeeze, squeeze < 10 ? 1 : 0) })}
                  </div>
                </>
              ) : (
                <div className="par-ask" style={{ color: "var(--text-muted)" }}>
                  {p(C.ask)}
                </div>
              )}
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[480px] flex-col items-center justify-center gap-5 p-5 text-center sm:min-h-[560px] sm:p-8">
            <div className="text-xs uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {t("game.final")}
            </div>
            <div
              className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
            >
              {score}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <div style={{ color: "var(--text-muted)" }}>
              {fill(p(C.hits), { n: hits, m: TOTAL_ROUNDS })}
              <br />
              {finest === null ? p(C.none) : fill(p(C.finest), { n: num(finest, finest >= 1 ? 1 : 2) })}
            </div>
            <button onClick={start} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {stage === "playing" && round && result
          ? `${result.correct ? p(C.right) : result.picked === null ? p(C.late) : p(C.wrong)}. ${p(C.angle)} ${angle(round.delta)}`
          : ""}
      </p>
    </GameShell>
  )
}

// The stage is a square that never outgrows the screen's height, so the
// sheet, both arrows and the line of feedback stay in view together.
const CSS = `
.par-stage{position:relative;flex:none;aspect-ratio:1/1;width:min(100%,560px,max(260px,100vh - 390px));width:min(100%,560px,max(260px,100dvh - 390px))}
.par-says{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:72px;text-align:center}
.par-ask{font-size:19px;line-height:1.2}
.par-verdict{font-size:22px;line-height:1.1;white-space:nowrap}
.par-detail{font-size:14px}
.par-note{font-size:12px;line-height:1.2}
@media (min-width:640px){.par-says{min-height:88px}.par-ask{font-size:26px}.par-verdict{font-size:32px}.par-detail{font-size:19px}.par-note{font-size:14px}}
.par-tab{position:absolute;display:flex;align-items:center;justify-content:center;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:1.5px solid var(--ink);border-radius:9999px;background:color-mix(in srgb,var(--surface-dark) 88%,var(--ink) 12%);color:var(--ink);cursor:pointer;transition:opacity .2s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.par-tab:disabled{cursor:default}
.par-tab:focus-visible{box-shadow:0 0 0 3px color-mix(in srgb,var(--ink) 35%,transparent)}
@media (min-width:640px){.par-tab{width:56px;height:56px;margin:-28px 0 0 -28px}}
.par-view{transform-box:view-box;transform-origin:0 0;transition:transform .7s cubic-bezier(.3,.1,.2,1)}
@keyframes par-in{from{opacity:0}}
.par-in{animation:par-in .2s ease-out both}
.par-dot{animation:par-in .25s ease-out .55s both}
@media (prefers-reduced-motion:reduce){.par-view{transition:none}.par-in,.par-dot{animation:none}}
`
