"use client"

// Pitch — which way did the second tone go?
//
// Two tones play one after the other. The second is the first moved up or
// down by `gap` cents (100 cents = a semitone). The gap starts at 100,
// shrinks ×0.7 per hit down to 3 and relaxes ×1.4 after a miss: the same
// staircase the colour drills use, pointed at the ear. The first tone lands
// somewhere new between 220 and 660 Hz every round, so there is nothing to
// anchor on. After each answer both pitches are drawn on a small ruler that
// spans exactly one semitone.
//
// All sound is synthesised in ./tone.ts. The audio context is only created
// from a click or key press, and closed again when the page goes away.

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react"
import { motion, AnimatePresence } from "motion/react"
import { GameShell } from "@/components/game-shell"
import { logRun } from "@/lib/trainer"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { C, fill } from "./copy"
import { GAP_MS, TONE_MS, audioSupported, centsToRatio, createEngine, type Engine } from "./tone"

const TOTAL_ROUNDS = 12
const GAP_START = 100 // cents
const GAP_FLOOR = 3
const SHRINK = 0.7
const RELAX = 1.4
const BASE_LOW = 220 // Hz
const BASE_HIGH = 660
const MIN_JUMP = 250 // cents between one round's first tone and the next one's
const POINTS_PER_LEVEL = 10
const SPEED_BONUS = 5
const BONUS_MS = 4000 // the bonus drains from the moment the second tone starts
const REVEAL_MS = 1600
const LEAD_FIRST_MS = 700 // a breath before the very first tone
const LEAD_MS = 350
const LEAD_REPLAY_MS = 150
const TEST_HZ = 440
const TEST_MS = 700
const BEST_KEY = "pitch.best"
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const PAPER = "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)"

interface Round {
  base: number // Hz, the first tone
  dir: 1 | -1 // the second tone went up or down
  gap: number // by this many cents
}

interface Result {
  picked: 1 | -1
  correct: boolean
  points: number
}

const randomBase = () => BASE_LOW * Math.pow(BASE_HIGH / BASE_LOW, Math.random())
const second = (r: Round) => r.base * centsToRatio(r.dir * r.gap)

function makeRound(gap: number, prev: Round | null): Round {
  let base = randomBase()
  // land well away from the last round, so the old pitch is no help
  for (let i = 0; prev && i < 12 && Math.abs(1200 * Math.log2(base / prev.base)) < MIN_JUMP; i++) {
    base = randomBase()
  }
  return { base, dir: Math.random() < 0.5 ? 1 : -1, gap }
}

const levelOf = (gap: number) =>
  Math.max(1, Math.round(Math.log(GAP_START / gap) / Math.log(1 / SHRINK)) + 1)

// 49, but 5.8: one decimal only once it matters.
const isWhole = (n: number) => n >= 9.95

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

const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// A mouse click should not park focus on a button: space has to stay free
// for "hear again". Tab still reaches everything.
const keepFocus = (e: MouseEvent) => e.preventDefault()

export default function PitchPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [gap, setGap] = useState(GAP_START)
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [smallest, setSmallest] = useState<number | null>(null)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const [audioOk, setAudioOk] = useState(true)
  const [sounding, setSounding] = useState<0 | 1 | 2>(0) // which tone is in the air
  const [busy, setBusy] = useState(false) // a pair is on its way through the speakers
  const [armed, setArmed] = useState(false) // the second tone has started: answers count
  const [testing, setTesting] = useState(false)
  const [tested, setTested] = useState(false)

  const engine = useRef<Engine | null>(null)
  const timeline = useRef<number[]>([])
  const testTimer = useRef(0)
  const busyRef = useRef(false)
  const bonusFrom = useRef<number | null>(null)
  const bonusGone = useRef(false)
  const resultsAt = useRef(0)
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setBest(loadBest())
    setAudioOk(audioSupported())
  }, [])

  const clearTimeline = useCallback(() => {
    timeline.current.forEach((id) => window.clearTimeout(id))
    timeline.current = []
  }, [])

  // Give the audio device back when the page goes away.
  useEffect(
    () => () => {
      clearTimeline()
      window.clearTimeout(testTimer.current)
      engine.current?.close()
      engine.current = null
    },
    [clearTimeline],
  )

  // Only ever called from a click or a key press.
  const wake = useCallback((): Engine | null => {
    if (!engine.current) engine.current = createEngine()
    if (!engine.current) {
      setAudioOk(false)
      return null
    }
    engine.current.resume()
    return engine.current
  }, [])

  const bonusLeft = useCallback(() => {
    if (bonusGone.current) return 0
    if (bonusFrom.current === null) return 1
    return Math.max(0, 1 - (performance.now() - bonusFrom.current) / BONUS_MS)
  }, [])

  // Queue both tones on the audio clock and walk the marks along with them.
  const playPair = useCallback(
    (r: Round, leadMs: number) => {
      const eng = engine.current
      if (!eng) return
      clearTimeline()
      eng.resume()
      eng.hush()
      eng.play([r.base, second(r)], leadMs)
      busyRef.current = true
      setBusy(true)
      setSounding(0)
      const first = leadMs + eng.lagMs()
      const next = first + TONE_MS + GAP_MS
      const at = (ms: number, fn: () => void) => timeline.current.push(window.setTimeout(fn, ms))
      at(first, () => setSounding(1))
      at(first + TONE_MS, () => setSounding(0))
      at(next, () => {
        setSounding(2)
        setArmed(true)
        if (bonusFrom.current === null) bonusFrom.current = performance.now()
      })
      at(next + TONE_MS, () => {
        setSounding(0)
        busyRef.current = false
        setBusy(false)
      })
    },
    [clearTimeline],
  )

  const testTone = useCallback(() => {
    const eng = wake()
    if (!eng) return
    eng.hush()
    eng.play([TEST_HZ], 40, TEST_MS)
    setTested(true)
    setTesting(true)
    window.clearTimeout(testTimer.current)
    testTimer.current = window.setTimeout(() => setTesting(false), 40 + eng.lagMs() + TEST_MS)
  }, [wake])

  const start = useCallback(() => {
    if (!wake()) return
    window.clearTimeout(testTimer.current)
    setTesting(false)
    const first = makeRound(GAP_START, null)
    setScore(0)
    setHits(0)
    setIndex(0)
    setGap(GAP_START)
    setSmallest(null)
    setIsNewBest(false)
    setRound(first)
    setResult(null)
    setArmed(false)
    bonusFrom.current = null
    bonusGone.current = false
    setStage("playing")
    playPair(first, LEAD_FIRST_MS)
    requestAnimationFrame(() =>
      boardRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }),
    )
  }, [wake, playPair])

  const finish = useCallback(
    (finalScore: number) => {
      clearTimeline()
      engine.current?.hush()
      busyRef.current = false
      setBusy(false)
      setSounding(0)
      const prev = loadBest()
      if (finalScore > prev) {
        saveBest(finalScore)
        setBest(finalScore)
        setIsNewBest(prev > 0)
      } else setBest(prev)
      logRun("pitch", finalScore)
      resultsAt.current = performance.now()
      setStage("results")
    },
    [clearTimeline],
  )

  const answer = useCallback(
    (picked: 1 | -1) => {
      if (!round || result || !armed) return
      const correct = picked === round.dir
      const level = levelOf(round.gap)
      const points = correct ? POINTS_PER_LEVEL * level + Math.round(SPEED_BONUS * bonusLeft()) : 0
      setResult({ picked, correct, points })
      setScore((s) => s + points)
      if (correct) {
        setHits((n) => n + 1)
        setSmallest((s) => (s === null ? round.gap : Math.min(s, round.gap)))
        setGap(Math.max(GAP_FLOOR, round.gap * SHRINK))
      } else {
        setGap(Math.min(GAP_START, round.gap * RELAX))
      }
      // No jingle here: the next pair needs a quiet ear. A tap on the wrist instead.
      try {
        navigator.vibrate?.(correct ? 15 : [30, 40, 30])
      } catch {
        /* no-op */
      }
    },
    [round, result, armed, bonusLeft],
  )

  const advance = useCallback(() => {
    if (!result) return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      finish(score)
      return
    }
    const r = makeRound(gap, round)
    setIndex(next)
    setRound(r)
    setResult(null)
    setArmed(false)
    bonusFrom.current = null
    bonusGone.current = false
    playPair(r, LEAD_MS)
  }, [result, index, gap, round, score, finish, playPair])

  // Free once the round is answered; before that it costs the speed bonus.
  const hearAgain = useCallback(() => {
    if (stage !== "playing" || !round || busyRef.current) return
    if (!result) bonusGone.current = true
    playPair(round, LEAD_REPLAY_MS)
  }, [stage, round, result, playPair])

  // Speed-bonus bar. It only starts to drain once the second tone sounds.
  useEffect(() => {
    if (stage !== "playing" || !round || result) return
    let raf = 0
    const tick = () => {
      const left = bonusLeft()
      if (barRef.current) barRef.current.style.transform = `scaleX(${left})`
      if (left > 0) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, round, result, bonusLeft])

  // Hold the reveal, then move on. A replay keeps it open until it has finished.
  useEffect(() => {
    if (!result || busy) return
    const id = setTimeout(advance, REVEAL_MS)
    return () => clearTimeout(id)
  }, [result, busy, advance])

  // Keyboard: arrows answer, space or R replays, Enter starts, restarts or
  // skips the reveal. Space and Enter are left alone on a focused control.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest("input, textarea, select, [contenteditable='true'], [role='listbox']")) return
      const onControl = !!el?.closest("button, a, summary, [role='button']")
      const key = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (stage === "playing") {
        if (key === "ArrowUp" || key === "ArrowDown") {
          e.preventDefault()
          if (!e.repeat) answer(key === "ArrowUp" ? 1 : -1)
        } else if (key === "r" || (key === "Space" && !onControl)) {
          e.preventDefault()
          if (!e.repeat) hearAgain()
        } else if (key === "Enter" && !onControl && result) {
          e.preventDefault()
          if (!e.repeat) advance()
        }
      } else if ((key === "Enter" || key === "Space") && !onControl) {
        e.preventDefault()
        // a late press meant for the last round must not skip the results
        if (!e.repeat && (stage === "intro" || performance.now() - resultsAt.current > 600)) start()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, result, answer, advance, hearAgain, start])

  // --- words and numbers ----------------------------------------------

  const num = (n: number, digits = isWhole(n) ? 0 : 1) => {
    const s = n.toFixed(digits)
    return lang === "cs" || lang === "fr" ? s.replace(".", ",") : s
  }
  const unit = (n: number) => p(isWhole(n) ? C.cents : C.centsDecimal)
  const cents = (n: number) => `${num(n)} ${unit(n)}`
  const hz = (f: number) => `${num(f, 1)} ${p(C.hz)}`

  const level = round ? levelOf(round.gap) : 1
  const lastRound = index + 1 >= TOTAL_ROUNDS
  const muted = { color: "var(--text-muted)" }
  const display = { fontFamily: "var(--font-display)" }

  const answerButton = (dir: 1 | -1) => {
    if (!round) return null
    const isAnswer = !!result && dir === round.dir
    const isPick = !!result && dir === result.picked
    return (
      <button
        type="button"
        onClick={() => answer(dir)}
        onMouseDown={keepFocus}
        aria-disabled={!armed || !!result}
        aria-label={p(dir === 1 ? C.higherKey : C.lowerKey)}
        className="flex min-h-[76px] touch-manipulation select-none items-center justify-center gap-3 px-3 py-2 text-sm sm:min-h-[84px]"
        style={{
          ...display,
          background: "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)",
          border: "1.5px solid var(--ink)",
          color: "var(--ink)",
          outline: isAnswer ? `3px solid ${GREEN}` : isPick ? `3px dashed ${RED}` : undefined,
          outlineOffset: 3,
          opacity: result ? (isAnswer || isPick ? 1 : 0.6) : armed ? 1 : 0.45,
          transition: "opacity 0.2s",
        }}
      >
        <span aria-hidden className="text-2xl leading-none">
          {dir === 1 ? "↑" : "↓"}
        </span>
        <span>{p(dir === 1 ? C.higher : C.lower)}</span>
      </button>
    )
  }

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <div
        ref={boardRef}
        className="relative flex min-h-[560px] w-full scroll-mt-[96px] flex-col lg:scroll-mt-[140px]"
        style={{ minHeight: "clamp(560px, calc(100svh - 180px), 660px)" }}
      >
        {/* The inky frame is its own layer so the wobble never bends the ruler. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: PAPER, border: "1.5px solid var(--ink)", filter: "url(#ink-wobble)" }}
        />

        {stage === "intro" && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center sm:gap-6 sm:p-8">
            <p className="max-w-lg text-base sm:text-lg" style={{ ...muted, ...display }}>
              {p(C.intro)}
            </p>
            {audioOk ? (
              <>
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={testTone}
                    className="flex min-h-[48px] touch-manipulation items-center gap-3 px-5 py-1 text-sm"
                    style={{ ...display, border: "1.5px solid var(--ink)", color: "var(--ink)" }}
                  >
                    <span
                      aria-hidden
                      className={`h-3.5 w-3.5 rounded-full transition-transform duration-150 motion-reduce:transition-none ${testing ? "motion-safe:scale-125" : ""}`}
                      style={{
                        border: "1.5px solid var(--ink)",
                        background: testing ? "var(--ink)" : "transparent",
                        filter: "url(#ink-wobble)",
                      }}
                    />
                    <span>{p(C.test)}</span>
                  </button>
                  {tested && (
                    <p className="max-w-sm text-[13px] sm:text-[14px]" style={{ ...muted, lineHeight: 1.4 }}>
                      {p(C.testHint)}
                    </p>
                  )}
                </div>
                <button onClick={start} className="btn-primary">
                  <span>{t("game.start")}</span>
                  <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
                </button>
                <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
                  {p(C.keys)}
                </div>
              </>
            ) : (
              <p className="max-w-md text-sm" style={{ color: "var(--ink)" }}>
                {p(C.noAudio)}
              </p>
            )}
          </div>
        )}

        {stage === "playing" && round && (
          <div className="relative flex flex-1 flex-col gap-3 p-[14px] sm:gap-[14px] sm:p-[22px]">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.3em]"
              style={muted}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>{p(C.level)} <strong style={{ color: "var(--ink)" }}>{level}</strong></span>
              <span>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong></span>
            </div>

            <div className="h-1.5 w-full" style={{ background: "color-mix(in srgb, var(--ink) 12%, transparent)" }}>
              <div
                key={index}
                ref={barRef}
                className="h-full w-full origin-left"
                style={{ background: result ? "transparent" : "var(--ink)", transform: "scaleX(1)" }}
              />
            </div>

            {/* the two marks, and the ruler they land on */}
            <div
              className="flex min-h-[250px] flex-1 flex-col px-[12px] py-[8px] sm:min-h-[270px]"
              style={{ border: "1.5px solid var(--ink)" }}
            >
              <div className="flex h-[44px] shrink-0 items-center justify-center text-center sm:h-[54px]">
                {result ? (
                  <motion.div
                    key="truth"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="text-lg leading-none sm:text-xl"
                    style={{ ...display, color: "var(--ink)" }}
                  >
                    {fill(p(round.dir === 1 ? C.wentUp : C.wentDown), { n: cents(round.gap) })}
                  </motion.div>
                ) : (
                  <div className="text-[11px] uppercase tracking-[0.3em] sm:text-[13px]" style={muted}>
                    {p(armed ? C.ask : C.listen)}
                  </div>
                )}
              </div>
              <Ruler
                round={round}
                revealed={!!result}
                tint={result ? (result.correct ? GREEN : RED) : "var(--ink)"}
                sounding={sounding}
                labels={result ? [hz(round.base), hz(second(round))] : null}
                legend={p(C.tick)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_auto_1fr] sm:gap-[14px]">
              {answerButton(-1)}
              <button
                type="button"
                onClick={hearAgain}
                onMouseDown={keepFocus}
                aria-disabled={busy}
                aria-label={p(C.againKey)}
                className="order-first col-span-2 flex min-h-[48px] touch-manipulation select-none items-center justify-center gap-2 px-6 py-1 text-sm sm:order-none sm:col-span-1 sm:min-h-[84px]"
                style={{
                  ...display,
                  border: "1.5px solid var(--ink)",
                  color: "var(--ink)",
                  opacity: busy ? 0.4 : 1,
                  transition: "opacity 0.2s",
                }}
              >
                <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
                <span>{p(C.again)}</span>
              </button>
              {answerButton(1)}
            </div>

            <div className="flex h-[40px] items-center justify-center sm:h-[56px]">
              <AnimatePresence>
                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="whitespace-nowrap text-lg sm:text-2xl"
                    style={{ ...display, color: result.correct ? GREEN : RED }}
                  >
                    {p(result.correct ? C.right : C.wrong)}{" "}
                    <span style={{ ...muted, fontSize: "0.65em" }}>
                      {result.correct ? `+${result.points}` : ""}
                      {!lastRound && `${result.correct ? " " : ""}· ${num(round.gap)} → ${cents(gap)}`}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="sr-only" role="status" aria-live="polite">
              {result &&
                `${p(result.correct ? C.right : C.wrong)}. ${fill(p(round.dir === 1 ? C.saidUp : C.saidDown), { n: cents(round.gap) })}.`}
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center sm:gap-[18px] sm:px-8 sm:py-6">
            <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
              {p(C.smallest)}
            </div>
            <div className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]" style={{ ...display, color: "var(--ink)" }}>
              {smallest === null ? "–" : num(smallest)}
              {smallest !== null && (
                <span className="ml-[0.25em] text-[0.32em]" style={muted}>
                  {unit(smallest)}
                </span>
              )}
            </div>
            <p className="max-w-md text-sm" style={{ ...muted, lineHeight: 1.45 }}>
              {smallest === null
                ? p(C.none)
                : `${smallest <= GAP_FLOOR ? `${p(C.floor)} ` : ""}${p(C.semitone)}`}
            </p>
            <div
              className="flex flex-wrap items-baseline justify-center gap-x-5 gap-y-1 whitespace-nowrap text-xs uppercase tracking-[0.2em] sm:text-sm sm:tracking-[0.3em]"
              style={muted}
            >
              <span>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong></span>
              <span>{isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}</span>
              <span>{fill(p(C.hits), { n: hits, m: TOTAL_ROUNDS })}</span>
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

// --- ruler ------------------------------------------------------------
//
// One semitone tall: 100 cents from the top tick to the bottom one, a tick
// every 10. Before the answer both marks rest level on the middle line. On
// the reveal they move apart by exactly the gap that was played, so a
// 100-cent gap spans the whole ruler and a 4-cent one barely opens.

function Ruler({
  round,
  revealed,
  tint,
  sounding,
  labels,
  legend,
}: {
  round: Round
  revealed: boolean
  tint: string
  sounding: 0 | 1 | 2
  labels: [string, string] | null
  legend: string
}) {
  const half = round.gap / 2
  const y1 = revealed ? 50 + round.dir * half : 50
  const y2 = revealed ? 50 - round.dir * half : 50
  return (
    <div aria-hidden className="relative mx-auto w-full max-w-[560px] flex-1">
      <div className="absolute inset-x-0 bottom-[38px] top-[26px] sm:bottom-[40px] sm:top-[28px]">
        <div className="absolute inset-y-0 left-1/2 w-[1.5px] -translate-x-1/2" style={{ background: "var(--ink)" }} />
        {Array.from({ length: 11 }, (_, i) => (
          <div
            key={i}
            className="absolute left-1/2 h-[1.5px] -translate-x-1/2 -translate-y-1/2"
            style={{
              top: `${i * 10}%`,
              width: i % 5 === 0 ? 30 : 16,
              background: "var(--ink)",
              opacity: i % 5 === 0 ? 0.9 : 0.5,
            }}
          />
        ))}
        {/* the gap itself, laid on the ruler */}
        <div
          className="absolute left-1/2 w-[5px] -translate-x-1/2 transition-opacity duration-300 motion-reduce:transition-none"
          style={{ top: `${50 - half}%`, height: `${round.gap}%`, background: tint, opacity: revealed ? 1 : 0 }}
        />
        <Mark n={1} side="left" y={y1} on={sounding === 1} solid={revealed} label={labels?.[0] ?? null} />
        <Mark n={2} side="right" y={y2} on={sounding === 2} solid={revealed} label={labels?.[1] ?? null} />
      </div>
      <div
        className="absolute inset-x-0 bottom-0 text-center text-[10px] uppercase leading-none tracking-[0.2em] sm:text-[11px]"
        style={{ color: "var(--text-muted)" }}
      >
        {legend}
      </div>
    </div>
  )
}

// An ink dot on a hairline that runs in to the ruler. It swells and fills
// while its tone sounds, which is the only cue the eye gets before the reveal.
function Mark({
  n,
  side,
  y,
  on,
  solid,
  label,
}: {
  n: 1 | 2
  side: "left" | "right"
  y: number
  on: boolean
  solid: boolean
  label: string | null
}) {
  const left = side === "left"
  const filled = on || solid
  return (
    <div
      className={`absolute h-0 transition-[top] ease-out motion-reduce:transition-none ${solid ? "duration-500" : "duration-200"}`}
      style={{ top: `${y}%`, left: left ? "2%" : "50%", right: left ? "50%" : "2%" }}
    >
      <div
        className={`absolute top-0 h-[1.5px] -translate-y-1/2 ${left ? "left-[13px] right-0 sm:left-[15px]" : "left-0 right-[13px] sm:right-[15px]"}`}
        style={{ background: "var(--ink)", opacity: 0.8 }}
      />
      {label && (
        <div
          className={`absolute bottom-[6px] whitespace-nowrap text-center text-[11px] leading-none sm:text-[13px] ${left ? "left-[30px] right-[6px] sm:left-[36px]" : "left-[6px] right-[30px] sm:right-[36px]"}`}
          style={{ color: "var(--text-muted)" }}
        >
          {label}
        </div>
      )}
      <div className={`absolute top-0 -translate-y-1/2 ${left ? "left-0" : "right-0"}`}>
        <div
          className={`flex h-[26px] w-[26px] items-center justify-center rounded-full text-[13px] font-bold leading-none transition-transform duration-150 ease-out motion-reduce:transition-none sm:h-[30px] sm:w-[30px] sm:text-[15px] ${on ? "motion-safe:scale-[1.45]" : ""}`}
          style={{
            fontFamily: "var(--font-display)",
            border: "1.5px solid var(--ink)",
            background: filled ? "var(--ink)" : PAPER,
            color: filled ? "var(--ink-inverse)" : "var(--ink)",
            boxShadow: on ? "0 0 0 5px color-mix(in srgb, var(--ink) 22%, transparent)" : "none",
            filter: "url(#ink-wobble)",
          }}
        >
          {n}
        </div>
      </div>
    </div>
  )
}
