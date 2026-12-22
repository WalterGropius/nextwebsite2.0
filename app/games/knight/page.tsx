"use client"

// Knight — how few moves from here to there?
//
// A knight and a marked square on an inked 8×8 board; the answer is the
// length of the shortest route, 1 to 6, found by breadth-first search
// (lib.ts). Nothing moves until the reveal, which draws one shortest route
// as hops. Level 1 keeps the target within three moves, level 2 within
// four, level 3 opens the whole board; from there every hit shortens the
// clock, down to five seconds. A miss steps one level back.

import { useCallback, useEffect, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { FILES, fileOf, makePuzzle, nameOf, rankOf, shortestPath, type Puzzle } from "./lib"
import { C, fill } from "./copy"

const TOTAL_ROUNDS = 12
const POINTS_PER_LEVEL = 10
const SPEED_BONUS = 5
const REVEAL_HIT_MS = 1300
const REVEAL_MISS_MS = 3000
const BEST_KEY = "knight.best"
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"

// What each level allows: how far the target may be, and how long you get.
const REACH = [3, 4, 6]
const CLOCK = [12, 12, 12, 10, 8.5, 7, 6, 5]
const reachAt = (level: number) => REACH[Math.min(level, REACH.length) - 1]
const clockAt = (level: number) => CLOCK[Math.min(level, CLOCK.length) - 1] * 1000

interface Result {
  picked: number | null // null = timed out
  correct: boolean
  points: number
}

// Square centres in the board's own units: 100 per square, a8 top left.
const cx = (sq: number) => fileOf(sq) * 100 + 50
const cy = (sq: number) => (7 - rankOf(sq)) * 100 + 50

// The knight, drawn for a 100-unit square: a filled ink silhouette with
// the eye and the collar cut out in the paper colour.
function Knight({ sq }: { sq: number }) {
  return (
    <g transform={`translate(${cx(sq) - 50} ${cy(sq) - 50})`} data-piece="knight">
      <path
        d="M27 84h46l-3-9H30zM33 72c1-14 12-20 14-32-5 5-11 9-18 8l-7-9c7-8 12-17 22-24l1-9 9 8c16 4 25 20 24 40-1 8-3 13-3 18z"
        style={{ fill: "var(--ink)" }}
      />
      <circle cx="42" cy="29" r="2.6" style={{ fill: "var(--surface-dark)" }} />
      <path d="M31 74.5h41" style={{ stroke: "var(--surface-dark)", strokeWidth: 2.2 }} />
    </g>
  )
}

export default function KnightPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState(1)
  const [roundLevel, setRoundLevel] = useState(1)
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [reach, setReach] = useState(0)
  const [top, setTop] = useState(1)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const remaining = useRef(0)
  const logged = useRef(false)
  const barRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const start = useCallback(() => {
    logged.current = false
    setScore(0)
    setHits(0)
    setReach(0)
    setTop(1)
    setIndex(0)
    setLevel(1)
    setRoundLevel(1)
    setIsNewBest(false)
    setPuzzle(makePuzzle(reachAt(1)))
    setResult(null)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      frameRef.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" })
    })
  }, [])

  const finish = useCallback((finalScore: number) => {
    if (logged.current) return
    logged.current = true
    const prev = loadBest(BEST_KEY)
    if (finalScore > prev) {
      saveBest(BEST_KEY, finalScore)
      setBest(finalScore)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun("knight", finalScore)
    setStage("results")
  }, [])

  const answer = useCallback(
    (picked: number | null) => {
      if (stage !== "playing" || !puzzle || result) return
      const correct = picked === puzzle.answer
      const total = clockAt(roundLevel)
      const frac = Math.max(0, remaining.current / total)
      const points = correct ? POINTS_PER_LEVEL * roundLevel + Math.round(SPEED_BONUS * frac) : 0
      setResult({ picked, correct, points })
      setScore((s) => s + points)
      if (correct) {
        setHits((n) => n + 1)
        setReach((r) => Math.max(r, puzzle.answer))
        setLevel(roundLevel + 1)
        setTop((v) => Math.max(v, roundLevel + 1))
        playSfx("/correct.wav", 0.4)
      } else {
        setLevel(Math.max(1, roundLevel - 1))
        playSfx(picked === null ? "/nb.wav" : "/incorrect.wav", 0.35)
      }
    },
    [stage, puzzle, result, roundLevel],
  )

  const advance = useCallback(() => {
    if (stage !== "playing" || !result) return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      finish(score)
      return
    }
    setIndex(next)
    setRoundLevel(level)
    setPuzzle((prev) => makePuzzle(reachAt(level), prev))
    setResult(null)
  }, [stage, result, index, level, score, finish])

  // Countdown. Running out counts as a miss.
  useEffect(() => {
    if (stage !== "playing" || !puzzle || result) return
    const total = clockAt(roundLevel)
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
  }, [stage, puzzle, result, roundLevel, answer])

  // The route stays up for a moment, longer after a miss, then the next
  // position comes on its own.
  useEffect(() => {
    if (stage !== "playing" || !result) return
    const id = window.setTimeout(advance, result.correct ? REVEAL_HIT_MS : REVEAL_MISS_MS)
    return () => window.clearTimeout(id)
  }, [stage, result, advance])

  // Keyboard: 1–6 answer; Enter or Space start, restart, or skip the reveal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (stage === "playing" && !result && /^[1-6]$/.test(e.key)) {
        e.preventDefault()
        answer(Number(e.key))
        return
      }
      if (e.key !== "Enter" && e.key !== " ") return
      if ((e.target as HTMLElement | null)?.closest?.("a, button, input, select, textarea")) return
      if (stage === "playing") {
        if (result) {
          e.preventDefault()
          advance()
        }
      } else {
        e.preventDefault()
        start()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, result, answer, advance, start])

  const route = puzzle && result ? shortestPath(puzzle.knight, puzzle.target) : []
  const muted = { color: "var(--text-muted)" }
  const display = { fontFamily: "var(--font-display)", color: "var(--ink)" }
  const keysHint = (txt: string) => (
    <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
      {txt}
    </div>
  )

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <div ref={frameRef} className="relative w-full scroll-mt-[96px] lg:scroll-mt-[136px]" style={{ minHeight: 560 }}>
        {/* The inky frame is its own layer so the wobble never touches the board. */}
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

        {stage === "playing" && puzzle && (
          <div className="relative flex min-h-[560px] flex-col gap-[12px] p-[14px] sm:gap-[14px] sm:p-[18px]">
            <div
              data-hud
              className="flex items-baseline justify-between gap-[8px] whitespace-nowrap text-[11px] uppercase leading-[16px] tracking-[0.12em] sm:text-[12px] sm:tracking-[0.3em]"
              style={muted}
            >
              <span>
                {t("game.round")} {index + 1} / {TOTAL_ROUNDS}
              </span>
              <span>
                {p(C.level)} <strong style={{ color: "var(--ink)" }}>{roundLevel}</strong>
              </span>
              <span>
                {t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong>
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

            <div className="flex flex-1 flex-col items-center justify-center">
              {/* board, answers and verdict share one column, as wide as the board */}
              <div
                className="flex flex-col gap-[12px] sm:gap-[14px]"
                style={{ width: "max(250px, min(100%, 500px, calc(100dvh - 344px)))" }}
              >
                <svg
                  role="img"
                  aria-label={fill(p(C.board), { a: nameOf(puzzle.knight), b: nameOf(puzzle.target) })}
                  viewBox="-64 -8 872 872"
                  data-knight={nameOf(puzzle.knight)}
                  data-target={nameOf(puzzle.target)}
                  data-answered={result ? "1" : "0"}
                  onClick={() => result && advance()}
                  className="block h-auto w-full select-none"
                  style={{
                    cursor: result ? "pointer" : "default",
                    fontFamily: "var(--font-display)",
                  }}
                >
                  {Array.from({ length: 64 }, (_, sq) => {
                    const dark = (fileOf(sq) + rankOf(sq)) % 2 === 0
                    return (
                      <rect
                        key={sq}
                        data-square={nameOf(sq)}
                        x={fileOf(sq) * 100}
                        y={(7 - rankOf(sq)) * 100}
                        width="100"
                        height="100"
                        style={{ fill: dark ? "color-mix(in srgb, var(--ink) 15%, transparent)" : "transparent" }}
                      />
                    )
                  })}
                  <rect
                    x="0"
                    y="0"
                    width="800"
                    height="800"
                    fill="none"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    style={{ stroke: "var(--ink)" }}
                  />
                  {FILES.split("").map((f, i) => (
                    <text
                      key={f}
                      x={i * 100 + 50}
                      y={846}
                      textAnchor="middle"
                      fontSize="38"
                      style={{ fill: "var(--text-muted)" }}
                    >
                      {f}
                    </text>
                  ))}
                  {Array.from({ length: 8 }, (_, r) => (
                    <text
                      key={r}
                      x={-30}
                      y={(7 - r) * 100 + 63}
                      textAnchor="middle"
                      fontSize="38"
                      style={{ fill: "var(--text-muted)" }}
                    >
                      {r + 1}
                    </text>
                  ))}

                  {/* the target: a red ring with its centre marked */}
                  <g data-piece="target" fill="none" style={{ stroke: RED }}>
                    <circle cx={cx(puzzle.target)} cy={cy(puzzle.target)} r="30" strokeWidth="7" />
                    <circle cx={cx(puzzle.target)} cy={cy(puzzle.target)} r="4" strokeWidth="6" />
                  </g>

                  {/* one shortest route, once the answer is in */}
                  {route.length > 1 && (
                    <g data-route={route.map(nameOf).join(" ")}>
                      <polyline
                        points={route.map((sq) => `${cx(sq)},${cy(sq)}`).join(" ")}
                        fill="none"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="2 16"
                        style={{ stroke: "var(--ink)" }}
                      />
                      {route.slice(1).map((sq, i) => {
                        const last = i === route.length - 2
                        return (
                          <g key={sq}>
                            <circle cx={cx(sq)} cy={cy(sq)} r="21" style={{ fill: last ? RED : "var(--ink)" }} />
                            <text
                              x={cx(sq)}
                              y={cy(sq) + 12}
                              textAnchor="middle"
                              fontSize="34"
                              fontWeight="700"
                              style={{ fill: last ? "#fff" : "var(--ink-inverse)" }}
                            >
                              {i + 1}
                            </text>
                          </g>
                        )
                      })}
                    </g>
                  )}

                  <Knight sq={puzzle.knight} />
                </svg>

                {/* from sm up the buttons line up with the board itself, not its labels */}
                <div
                  className="flex items-center gap-[6px] sm:ml-[7.34%] sm:mr-[0.92%] sm:gap-[10px]"
                  role="group"
                  aria-label={p(C.ask)}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => {
                    const isAnswer = !!result && n === puzzle.answer
                    const isPick = !!result && n === result.picked
                    return (
                      <button
                        key={n}
                        type="button"
                        data-answer={n}
                        onClick={() => answer(n)}
                        disabled={!!result}
                        aria-label={fill(p(C.answer), { n })}
                        className="flex min-h-[52px] min-w-0 flex-1 items-center justify-center text-[25px] leading-none sm:min-h-[56px] sm:text-[28px]"
                        style={{
                          background: "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)",
                          border: "1.5px solid var(--ink)",
                          color: "var(--ink)",
                          fontFamily: "var(--font-display)",
                          outline: isAnswer ? `3px solid ${GREEN}` : isPick ? `3px dashed ${RED}` : "none",
                          outlineOffset: -1,
                          opacity: result && !isAnswer && !isPick ? 0.5 : 1,
                          transition: "opacity 0.2s",
                        }}
                      >
                        {n}
                      </button>
                    )
                  })}
                </div>

                <div
                  aria-live="polite"
                  data-feedback
                  className="flex min-h-[30px] items-center justify-center text-center text-[19px] leading-tight sm:ml-[7.34%] sm:mr-[0.92%] sm:text-[22px]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {result ? (
                    <span style={{ color: result.correct ? GREEN : RED }}>
                      {result.correct
                        ? p(C.right)
                        : fill(p(result.picked === null ? C.late : C.wrong), { n: puzzle.answer })}{" "}
                      <span style={{ ...muted, fontSize: "0.65em" }}>
                        {result.correct ? `+${result.points} · ` : ""}
                        {p(C.route)}
                      </span>
                    </span>
                  ) : (
                    <span style={muted}>{p(C.ask)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-5 p-8 text-center">
            <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
              {t("game.final")}
            </div>
            <div className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]" style={display} data-final={score}>
              {score}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={muted}>
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <div style={muted}>
              {fill(p(C.hits), { n: hits, m: TOTAL_ROUNDS })}
              <br />
              {reach === 0 ? p(C.none) : fill(p(C.reach), { n: reach })}
              <br />
              {fill(p(C.top), { n: top })}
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
