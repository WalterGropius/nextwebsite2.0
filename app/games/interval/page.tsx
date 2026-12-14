"use client"

// Interval — two notes, name the distance between them.
//
// A run starts with three intervals in play (octave, perfect fifth, major
// third). Every hit lets one more in, every miss sends the newest one back
// out; the rules live in ./lib.ts. Once five are in play some pairs fall
// instead of rising, and from eight on some sound together. After each
// answer the two notes are drawn on a strip of piano keys, so the distance
// can be seen and counted as well as heard.
//
// The voice (./voice.ts) is built like the one /games/pitch uses, so the two
// ear drills sound like the same instrument. Every sound starts from a click
// or a key press, nothing loops, and the audio device is handed back when
// the tab is hidden or the page goes away.

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react"
import { motion, AnimatePresence } from "motion/react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, saveBest } from "@/lib/trainer"
import { C, NAMES, fill } from "./copy"
import {
  ALL,
  MAX_SIZE,
  START_SIZE,
  TOTAL_ROUNDS,
  UNLOCK_ORDER,
  grow,
  makeRound,
  notesOf,
  pointsFor,
  setOf,
  shrink,
  type Mode,
  type Round,
} from "./lib"
import { GAP_MS, audioSupported, createVoice, type Voice } from "./voice"

const SLUG = "interval"
const BEST_KEY = "interval.best"
const NOTE_MS = 600 // each note of a pair played one after the other
const CHORD_MS = 1150 // both notes together
const LEAD_FIRST_MS = 700 // a breath before the very first note
const LEAD_MS = 350
const LEAD_REPLAY_MS = 150
const TEST_HZ = 440
const TEST_MS = 700
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const PAPER = "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)"

// The number row by position, not by character: a Czech or French layout
// needs shift for digits, and the two keys after 0 differ everywhere.
const KEY_SEMIS: Record<string, number> = {
  Digit1: 1,
  Digit2: 2,
  Digit3: 3,
  Digit4: 4,
  Digit5: 5,
  Digit6: 6,
  Digit7: 7,
  Digit8: 8,
  Digit9: 9,
  Digit0: 10,
  Minus: 11,
  Equal: 12,
  Numpad1: 1,
  Numpad2: 2,
  Numpad3: 3,
  Numpad4: 4,
  Numpad5: 5,
  Numpad6: 6,
  Numpad7: 7,
  Numpad8: 8,
  Numpad9: 9,
  Numpad0: 10,
}

/** 0 silence, 1 first note, 2 second note, 3 both at once */
type Sounding = 0 | 1 | 2 | 3

interface Result {
  picked: number
  correct: boolean
  points: number
  /** the interval this answer let in or sent back out, if any */
  moved: { kind: "in" | "out"; semis: number } | null
}

interface Miss {
  was: number
  said: number
}

const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// A mouse click should not park focus on a button: space has to stay free
// for "hear again". Tab still reaches everything.
const keepFocus = (e: MouseEvent) => e.preventDefault()

export default function IntervalPage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState(START_SIZE) // how many intervals are in play this round
  const [nextSize, setNextSize] = useState(START_SIZE)
  const [fresh, setFresh] = useState<number | null>(null) // the interval that has only just come in
  const [round, setRound] = useState<Round | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [hits, setHits] = useState(0)
  const [widest, setWidest] = useState(START_SIZE)
  const [misses, setMisses] = useState<Miss[]>([])
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const [audioOk, setAudioOk] = useState(true)
  const [sounding, setSounding] = useState<Sounding>(0)
  const [which, setWhich] = useState<"answer" | "pick">("answer") // which pair is in the air
  const [busy, setBusy] = useState(false)
  const [armed, setArmed] = useState(false) // the pair has been heard: answers count
  const [testing, setTesting] = useState(false)
  const [tested, setTested] = useState(false)

  const engine = useRef<Voice | null>(null)
  const timeline = useRef<number[]>([])
  const testTimer = useRef(0)
  const busyRef = useRef(false)
  const replayed = useRef(false)
  const logged = useRef(false)
  const resultsAt = useRef(0)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setBest(loadBest(BEST_KEY))
    setAudioOk(audioSupported())
  }, [])

  const clearTimeline = useCallback(() => {
    timeline.current.forEach((id) => window.clearTimeout(id))
    timeline.current = []
  }, [])

  const silence = useCallback(() => {
    clearTimeline()
    window.clearTimeout(testTimer.current)
    engine.current?.close()
    engine.current = null
    busyRef.current = false
    setBusy(false)
    setSounding(0)
    setTesting(false)
  }, [clearTimeline])

  // Hand the audio device back when the tab is hidden or the page goes away.
  // The next click or key press builds a fresh one.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) silence()
    }
    document.addEventListener("visibilitychange", onHide)
    window.addEventListener("pagehide", silence)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      window.removeEventListener("pagehide", silence)
      clearTimeline()
      window.clearTimeout(testTimer.current)
      engine.current?.close()
      engine.current = null
    }
  }, [silence, clearTimeline])

  // Only ever called from a click or a key press.
  const wake = useCallback((): Voice | null => {
    if (!engine.current) engine.current = createVoice()
    if (!engine.current) {
      setAudioOk(false)
      return null
    }
    engine.current.resume()
    return engine.current
  }, [])

  // Queue a pair on the audio clock and walk the marks along with it.
  const sound = useCallback(
    (r: Round, leadMs: number, pair: "answer" | "pick") => {
      const eng = wake()
      if (!eng) return
      clearTimeline()
      eng.hush()
      const [a, b] = notesOf(r)
      busyRef.current = true
      setBusy(true)
      setSounding(0)
      setWhich(pair)
      const at = (ms: number, fn: () => void) => timeline.current.push(window.setTimeout(fn, ms))
      const first = leadMs + eng.lagMs()
      const done = () => {
        setSounding(0)
        busyRef.current = false
        setBusy(false)
      }
      if (r.mode === "together") {
        eng.play([a, b], leadMs, CHORD_MS, true)
        at(first, () => {
          setSounding(3)
          setArmed(true)
        })
        at(first + CHORD_MS, done)
      } else {
        eng.play([a, b], leadMs, NOTE_MS)
        const next = first + NOTE_MS + GAP_MS
        at(first, () => setSounding(1))
        at(first + NOTE_MS, () => setSounding(0))
        at(next, () => {
          setSounding(2)
          setArmed(true)
        })
        at(next + NOTE_MS, done)
      }
    },
    [wake, clearTimeline],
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
    const first = makeRound(START_SIZE, null, null)
    setScore(0)
    setHits(0)
    setIndex(0)
    setSize(START_SIZE)
    setNextSize(START_SIZE)
    setFresh(null)
    setWidest(START_SIZE)
    setMisses([])
    setIsNewBest(false)
    setRound(first)
    setResult(null)
    setArmed(false)
    replayed.current = false
    logged.current = false
    setStage("playing")
    sound(first, LEAD_FIRST_MS, "answer")
    requestAnimationFrame(() =>
      boardRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }),
    )
  }, [wake, sound])

  // The second half of a double click on the last "next" must not land on
  // "again" and wipe the results before they have been read.
  const restart = useCallback(() => {
    if (performance.now() - resultsAt.current > 600) start()
  }, [start])

  const finish = useCallback(
    (finalScore: number) => {
      clearTimeline()
      engine.current?.hush()
      busyRef.current = false
      setBusy(false)
      setSounding(0)
      const prev = loadBest(BEST_KEY)
      if (finalScore > prev) {
        saveBest(BEST_KEY, finalScore)
        setBest(finalScore)
        setIsNewBest(prev > 0)
      } else setBest(prev)
      if (!logged.current) {
        logged.current = true
        logRun(SLUG, finalScore)
      }
      resultsAt.current = performance.now()
      setStage("results")
    },
    [clearTimeline],
  )

  const answer = useCallback(
    (picked: number) => {
      if (!round || result || !armed) return
      if (!setOf(size).includes(picked)) return // not in play yet
      const correct = picked === round.semis
      const points = correct ? pointsFor(size, replayed.current) : 0
      const after = correct ? grow(size) : shrink(size)
      const moved: Result["moved"] =
        after > size
          ? { kind: "in", semis: UNLOCK_ORDER[after - 1] }
          : after < size
            ? { kind: "out", semis: UNLOCK_ORDER[size - 1] }
            : null
      setResult({ picked, correct, points, moved })
      setScore((s) => s + points)
      setNextSize(after)
      if (correct) {
        setHits((n) => n + 1)
        setWidest((w) => Math.max(w, after))
      } else {
        setMisses((m) => [...m, { was: round.semis, said: picked }])
      }
      // No jingle: the ear should stay on the two notes. A tap on the wrist instead.
      try {
        navigator.vibrate?.(correct ? 15 : [30, 40, 30])
      } catch {
        /* no-op */
      }
    },
    [round, result, armed, size],
  )

  const advance = useCallback(() => {
    if (!result || !round) return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      finish(score)
      return
    }
    const news = result.moved?.kind === "in" ? result.moved.semis : null
    const r = makeRound(nextSize, round, news)
    setIndex(next)
    setSize(nextSize)
    setFresh(news)
    setRound(r)
    setResult(null)
    setArmed(false)
    replayed.current = false
    sound(r, LEAD_MS, "answer")
  }, [result, round, index, nextSize, score, finish, sound])

  // Free once the round is answered; before that it costs the first-listen
  // bonus, unless the pair never got to finish (the tab was hidden).
  const hearAgain = useCallback(() => {
    if (stage !== "playing" || !round || busyRef.current) return
    if (!result && armed) replayed.current = true
    sound(round, LEAD_REPLAY_MS, "answer")
  }, [stage, round, result, armed, sound])

  // After a miss: the same lower note with the interval that was named.
  const hearPick = useCallback(() => {
    if (stage !== "playing" || !round || !result || result.correct || busyRef.current) return
    sound({ low: round.low, semis: result.picked, mode: round.mode }, LEAD_REPLAY_MS, "pick")
  }, [stage, round, result, sound])

  // Keyboard: the number row answers, space or R replays, Enter starts,
  // moves on or restarts. Space and Enter are left alone on a focused control.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest("input, textarea, select, [contenteditable='true'], [role='listbox']")) return
      const onControl = !!el?.closest("button, a, summary, [role='button']")
      const key = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (stage === "playing") {
        const semis = KEY_SEMIS[e.code]
        if (semis) {
          e.preventDefault()
          if (!e.repeat) answer(semis)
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
        if (!e.repeat && audioOk && (stage === "intro" || performance.now() - resultsAt.current > 600)) start()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, result, audioOk, answer, advance, hearAgain, start])

  // --- words ------------------------------------------------------------

  const name = (semis: number) => p(NAMES[semis])
  const semitones = (n: number) =>
    fill(p(n === 1 ? C.semitoneOne : n < 5 ? C.semitoneFew : C.semitoneMany), { n })
  const modeWord = (m: Mode) => p(m === "up" ? C.up : m === "down" ? C.down : C.together)

  const inPlay = setOf(size)
  const lastRound = index + 1 >= TOTAL_ROUNDS
  const muted = { color: "var(--text-muted)" }
  const display = { fontFamily: "var(--font-display)" }
  const mixed = misses.filter((m, i) => misses.findIndex((o) => o.was === m.was && o.said === m.said) === i).slice(0, 4)

  const intervalButton = (semis: number) => {
    if (!round) return null
    const open = inPlay.includes(semis)
    const isAnswer = !!result && semis === round.semis
    const isPick = !!result && semis === result.picked
    const live = open && armed && !result
    return (
      <button
        key={semis}
        type="button"
        onClick={() => answer(semis)}
        onMouseDown={keepFocus}
        aria-disabled={!live}
        aria-label={open ? `${name(semis)}, ${semitones(semis)}` : `${name(semis)}, ${p(C.locked)}`}
        data-semis={semis}
        data-open={open ? "1" : "0"}
        className="relative flex min-h-[52px] touch-manipulation select-none items-center justify-center px-2 pb-[5px] pt-[13px] text-center text-[15px] leading-[1.02] sm:min-h-[60px] sm:text-[19px]"
        style={{
          ...display,
          background: open ? "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)" : "transparent",
          border: open ? "1.5px solid var(--ink)" : "1.5px dashed color-mix(in srgb, var(--ink) 45%, transparent)",
          color: "var(--ink)",
          outline: isAnswer ? `3px solid ${GREEN}` : isPick ? `3px dashed ${RED}` : undefined,
          outlineOffset: 2,
          opacity: !open ? 0.34 : result ? (isAnswer || isPick ? 1 : 0.55) : armed ? 1 : 0.5,
          cursor: live ? "pointer" : "default",
          transition: "opacity 0.2s",
        }}
      >
        <span
          aria-hidden
          className="absolute right-[6px] top-[4px] text-[10px] leading-none tracking-[0.05em] sm:text-[12px]"
          style={{ ...muted, fontFamily: "inherit" }}
        >
          {semis}
        </span>
        {open && fresh === semis && !result && (
          <span
            aria-hidden
            className="absolute left-[6px] top-[5px] h-[7px] w-[7px] rounded-full"
            style={{ background: RED }}
          />
        )}
        <span style={{ textWrap: "balance" }}>{name(semis)}</span>
      </button>
    )
  }

  const quietButton =
    "flex min-h-[48px] touch-manipulation select-none items-center justify-center gap-2 px-3 py-1 text-[15px] leading-[1.05] sm:min-h-[52px] sm:px-5 sm:text-[19px]"

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <div
        ref={boardRef}
        className="relative flex min-h-[560px] w-full scroll-mt-[96px] flex-col lg:scroll-mt-[140px]"
        style={{ minHeight: "clamp(560px, calc(100svh - 180px), 660px)" }}
      >
        {/* The inky frame is its own layer so the wobble never bends the keys. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: PAPER, border: "1.5px solid var(--ink)", filter: "url(#ink-wobble)" }}
        />

        {stage === "intro" && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center sm:gap-6 sm:p-8">
            <p className="max-w-[900px] text-[19px] leading-[1.45] sm:text-[26px]" style={{ ...muted, ...display }}>
              {p(C.intro)}
            </p>
            {audioOk ? (
              <>
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={testTone}
                    onMouseDown={keepFocus}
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
                <div
                  className="hidden max-w-xl text-[12px] uppercase leading-[1.5] tracking-[0.16em] [@media(hover:hover)]:block"
                  style={muted}
                >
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
              <span data-round={index + 1}>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span data-size={size}>{p(C.inPlay)} <strong style={{ color: "var(--ink)" }}>{size}</strong></span>
              <span data-score={score}>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong></span>
            </div>

            {/* what is heard, and after the answer, where it lies on the keys */}
            <div
              className="flex min-h-[190px] flex-1 flex-col items-center px-[10px] py-[8px] sm:min-h-[220px] sm:px-[14px]"
              style={{ border: "1.5px solid var(--ink)" }}
            >
              <div className="flex h-[40px] shrink-0 items-center justify-center text-center sm:h-[50px]">
                {result ? (
                  <motion.div
                    key="truth"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="text-xl leading-none sm:text-2xl"
                    style={{ ...display, color: "var(--ink)" }}
                  >
                    {name(round.semis)}
                  </motion.div>
                ) : (
                  <div className="text-[11px] uppercase tracking-[0.3em] sm:text-[13px]" style={muted}>
                    {p(armed ? C.ask : C.listen)}
                  </div>
                )}
              </div>
              <div className="flex w-full flex-1 items-center justify-center">
                {result ? (
                  <Keys
                    round={round}
                    picked={result.correct ? null : result.picked}
                    sounding={sounding}
                    which={which}
                  />
                ) : (
                  <Pair sounding={sounding} together={armed && round.mode === "together"} />
                )}
              </div>
              <div
                className="flex h-[26px] shrink-0 items-center justify-center whitespace-nowrap text-[11px] uppercase tracking-[0.16em] sm:h-[30px] sm:text-[12px] sm:tracking-[0.24em]"
                style={muted}
              >
                {result ? `${semitones(round.semis)} · ${modeWord(round.mode)}` : ""}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">{ALL.map(intervalButton)}</div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={hearAgain}
                onMouseDown={keepFocus}
                aria-disabled={busy}
                aria-label={p(C.againKey)}
                data-act="again"
                className={`${quietButton} flex-1`}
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
              {result && !result.correct && (
                <button
                  type="button"
                  onClick={hearPick}
                  onMouseDown={keepFocus}
                  aria-disabled={busy}
                  data-act="pick"
                  className={`${quietButton} flex-1`}
                  style={{
                    ...display,
                    border: `1.5px dashed ${RED}`,
                    color: "var(--ink)",
                    opacity: busy ? 0.4 : 1,
                    transition: "opacity 0.2s",
                  }}
                >
                  <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
                  <span>{p(C.yourPick)}</span>
                </button>
              )}
              {result && (
                <button
                  type="button"
                  onClick={advance}
                  onMouseDown={keepFocus}
                  aria-label={p(lastRound ? C.resultsKey : C.nextKey)}
                  data-act="next"
                  className={`${quietButton} flex-1`}
                  style={{
                    ...display,
                    background: "var(--ink)",
                    border: "1.5px solid var(--ink)",
                    color: "var(--ink-inverse)",
                  }}
                >
                  <span>{lastRound ? t("game.results") : t("game.next")}</span>
                  <span aria-hidden>→</span>
                </button>
              )}
            </div>

            <div className="flex h-[34px] items-center justify-center sm:h-[44px]">
              <AnimatePresence>
                {result && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="whitespace-nowrap text-lg sm:text-2xl"
                    style={{ ...display, color: result.correct ? GREEN : RED }}
                    data-verdict={result.correct ? "right" : "wrong"}
                  >
                    {p(result.correct ? C.right : C.wrong)}{" "}
                    <span style={{ ...muted, fontSize: "0.65em" }}>
                      {result.correct ? `+${result.points}` : ""}
                      {result.moved &&
                        !lastRound &&
                        `${result.correct ? " " : ""}· ${fill(p(result.moved.kind === "in" ? C.newIn : C.backOut), { name: name(result.moved.semis) })}`}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="sr-only" role="status" aria-live="polite">
              {result &&
                `${p(result.correct ? C.right : C.wrong)}. ${fill(p(C.itWas), { name: name(round.semis) })}, ${modeWord(round.mode)}.${
                  result.correct ? "" : ` ${fill(p(C.youSaid), { name: name(result.picked) })}.`
                }`}
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center sm:gap-[18px] sm:px-8 sm:py-6">
            <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
              {t("game.score")}
            </div>
            <div
              className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ ...display, color: "var(--ink)" }}
              data-final={score}
            >
              {score}
            </div>
            <div
              className="flex flex-wrap items-baseline justify-center gap-x-5 gap-y-1 whitespace-nowrap text-xs uppercase tracking-[0.2em] sm:text-sm sm:tracking-[0.3em]"
              style={muted}
            >
              <span>{isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}</span>
              <span>{fill(p(C.hits), { n: hits, m: TOTAL_ROUNDS })}</span>
            </div>
            <p className="max-w-md text-sm" style={{ ...muted, lineHeight: 1.45 }}>
              {fill(p(C.widest), { n: widest, m: MAX_SIZE })}
              <br />
              {mixed.length === 0
                ? p(C.clean)
                : `${p(C.mixedUp)}: ${mixed.map((m) => fill(p(C.mixedPair), { a: name(m.was), b: name(m.said) })).join(", ")}`}
            </p>
            <button onClick={restart} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
          </div>
        )}
      </div>
    </GameShell>
  )
}

// --- before the answer --------------------------------------------------
//
// Two ink dots, one per note. Each swells and fills while its note sounds,
// which is all the eye gets until an interval has been named.

function Pair({ sounding, together }: { sounding: Sounding; together: boolean }) {
  const dot = (n: 1 | 2) => {
    const on = sounding === n || sounding === 3
    return (
      <div
        className={`flex h-[44px] w-[44px] items-center justify-center rounded-full text-[18px] leading-none transition-transform duration-150 ease-out motion-reduce:transition-none sm:h-[52px] sm:w-[52px] sm:text-[21px] ${on ? "motion-safe:scale-[1.3]" : ""}`}
        style={{
          fontFamily: "var(--font-display)",
          border: "1.5px solid var(--ink)",
          background: on ? "var(--ink)" : PAPER,
          color: on ? "var(--ink-inverse)" : "var(--ink)",
          boxShadow: on ? "0 0 0 6px color-mix(in srgb, var(--ink) 20%, transparent)" : "none",
          filter: "url(#ink-wobble)",
        }}
      >
        {n}
      </div>
    )
  }
  return (
    <div aria-hidden className="flex items-center justify-center">
      {dot(1)}
      <div
        className="h-0 w-[64px] sm:w-[96px]"
        style={{ borderTop: `1.5px ${together ? "solid" : "dashed"} color-mix(in srgb, var(--ink) 55%, transparent)` }}
      />
      {dot(2)}
    </div>
  )
}

// --- after the answer ---------------------------------------------------
//
// Eleven white keys of a piano, starting on the C or the F at or below the
// lower note: always enough to hold an octave above it. The two notes that
// were played are inked in and numbered in the order they sounded; an arc
// joins them, and every key in between carries a small dot, so the
// semitones can be counted. After a miss the key the named interval would
// have landed on is ringed in dashes.

const KEY_W = 27
const KEY_H = 66
const BLACK_W = 16
const BLACK_H = 40
const WHITE_KEYS = 11
const WHITE_BEFORE = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6] // white keys below, per pitch class
const IS_BLACK = [false, true, false, true, false, false, true, false, true, false, true, false]

// white keys from the bottom of the keyboard up to this note
const whitesBelow = (midi: number) => Math.floor(midi / 12) * 7 + WHITE_BEFORE[midi % 12]

/** The C or F at or below a note: the two places a group of black keys begins. */
function stripStart(midi: number) {
  const pc = midi % 12
  return midi - pc + (pc >= 5 ? 5 : 0)
}

function keyAt(midi: number, from: number) {
  const white = whitesBelow(midi) - whitesBelow(from)
  const black = IS_BLACK[midi % 12]
  return {
    midi,
    black,
    x: black ? (white + 1) * KEY_W - BLACK_W / 2 : white * KEY_W,
    cx: black ? (white + 1) * KEY_W : (white + 0.5) * KEY_W,
    cy: black ? 25 : 52,
  }
}

function Keys({
  round,
  picked,
  sounding,
  which,
}: {
  round: Round
  picked: number | null
  sounding: Sounding
  which: "answer" | "pick"
}) {
  const from = stripStart(round.low)
  const low = round.low
  const high = round.low + round.semis
  const wrong = picked === null ? null : round.low + picked
  // eleven white keys reach a fourth above the octave from C, a tritone above it from F
  const all = Array.from({ length: from % 12 === 0 ? 18 : 19 }, (_, i) => keyAt(from + i, from))
  const whites = all.filter((k) => !k.black).slice(0, WHITE_KEYS)
  const blacks = all.filter((k) => k.black)
  const a = keyAt(low, from)
  const b = keyAt(high, from)
  const w = wrong === null ? null : keyAt(wrong, from)

  // the order the notes were played in
  const order = round.mode === "down" ? [high, low] : [low, high]
  const pickOrder = wrong === null ? order : round.mode === "down" ? [wrong, low] : [low, wrong]
  const inAir = (midi: number) => {
    const o = which === "pick" ? pickOrder : order
    return sounding === 3 ? o.includes(midi) : sounding > 0 && o[sounding - 1] === midi
  }

  const mid = (a.cx + b.cx) / 2
  const lift = Math.min(13, 7 + (b.cx - a.cx) * 0.05)
  const top = -4 - lift * 2 // the control point of the arc
  const tip = round.mode === "down" ? a : b // where the arrow lands
  // the arrowhead: two short strokes leaning back along the arc
  const back = Math.atan2(top + 4, mid - tip.cx)
  const barb = (turn: number) =>
    `${tip.cx + 7 * Math.cos(back + turn)} ${-4 + 7 * Math.sin(back + turn)}`
  const steps = all.filter((k) => k.midi > low && k.midi < high)

  const fillOf = (k: { midi: number; black: boolean }) =>
    k.midi === low || k.midi === high
      ? k.black
        ? GREEN
        : `color-mix(in srgb, ${GREEN} 42%, ${PAPER})`
      : k.black
        ? "var(--ink)"
        : PAPER

  const mark = (k: ReturnType<typeof keyAt>, n: number) => (
    <g key={`m${n}`}>
      {inAir(k.midi) && (
        <circle cx={k.cx} cy={k.cy} r={14.5} fill="color-mix(in srgb, var(--ink) 24%, transparent)" />
      )}
      <circle cx={k.cx} cy={k.cy} r={inAir(k.midi) ? 10.4 : 9.2} fill="var(--ink)" stroke={PAPER} strokeWidth={1.5} />
      {round.mode !== "together" && (
        <text
          x={k.cx}
          y={k.cy + 4}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={700}
          fill="var(--ink-inverse)"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {n}
        </text>
      )}
    </g>
  )

  return (
    <svg
      aria-hidden
      viewBox={`-2 -22 ${WHITE_KEYS * KEY_W + 4} ${KEY_H + 26}`}
      className="h-auto w-full max-w-[470px]"
      style={{ overflow: "visible" }}
    >
      {whites.map((k) => (
        <rect key={k.midi} x={k.x} y={0} width={KEY_W} height={KEY_H} fill={fillOf(k)} stroke="var(--ink)" strokeWidth={1} />
      ))}
      {blacks.map((k) => (
        <rect key={k.midi} x={k.x} y={0} width={BLACK_W} height={BLACK_H} fill={fillOf(k)} stroke="var(--ink)" strokeWidth={1} />
      ))}

      {/* one small dot per semitone on the way */}
      {steps.map((k) => (
        <circle key={k.midi} cx={k.cx} cy={k.cy} r={2.2} fill={k.black ? "var(--ink-inverse)" : "var(--ink)"} opacity={0.6} />
      ))}

      {/* the key the named interval would have reached */}
      {w && (
        <g>
          <rect
            x={w.x + 1.5}
            y={1.5}
            width={(w.black ? BLACK_W : KEY_W) - 3}
            height={(w.black ? BLACK_H : KEY_H) - 3}
            fill="none"
            stroke={RED}
            strokeWidth={2}
            strokeDasharray="4 3"
          />
          {inAir(w.midi) && <circle cx={w.cx} cy={w.cy} r={10} fill={RED} opacity={0.55} />}
        </g>
      )}

      {/* the distance, drawn above the keys */}
      <path
        d={`M ${a.cx} -4 Q ${mid} ${top} ${b.cx} -4`}
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.5}
        strokeLinecap="round"
      />
      {round.mode !== "together" && (
        <path
          d={`M ${barb(0.5)} L ${tip.cx} -4 L ${barb(-0.5)}`}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {mark(round.mode === "down" ? b : a, 1)}
      {mark(round.mode === "down" ? a : b, 2)}
    </svg>
  )
}
