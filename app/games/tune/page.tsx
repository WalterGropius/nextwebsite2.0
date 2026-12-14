"use client"

// Tune — bring your string to the reference, by ear alone.
//
// Each round deals a reference pitch and a second string that starts some
// cents away from it. A wheel turns that string; committing scores the
// distance that is left (full marks inside 2 cents, nothing from 30 out).
// The rules and the level ladder live in ./lib.ts, the two voices in
// ./sound.ts.
//
// The wheel is deliberately blind. It has no scale, no stops to feel and no
// centre: its ridges sit at a random angle each round and a pixel of drag is
// worth a different number of cents every time. The only way to know where
// you are is to sound the strings and listen, best of all both together,
// where the mistuning is heard as beating.
//
// Every sound starts from a click, a drag or a key press and rings once.
// The audio clock is stopped when the tab is hidden and the device handed
// back when the page goes away.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { motion, useReducedMotion } from "motion/react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, saveBest } from "@/lib/trainer"
import { C, fill } from "./copy"
import {
  COARSE,
  FINE,
  FULL_WITHIN,
  MAX_LEVEL,
  NUDGE,
  RANGE,
  TOTAL_ROUNDS,
  ZERO_AT,
  centsToRatio,
  levelSpec,
  makeRound,
  nextLevel,
  pointsFor,
  type Round,
} from "./lib"
import { createStrings, stringsSupported, type Pluck, type Strings } from "./sound"

const SLUG = "tune"
const BEST_KEY = "tune.best"
const LEAD_FIRST_MS = 600 // a breath before the very first note
const LEAD_MS = 300
const LEAD_HEAR_MS = 40
const PREVIEW_MS = 1300 // each string is introduced for this long, at most
const PREVIEW_GAP_MS = 220
const BOTH_LEVEL = 0.7 // each string, when the two ring together
const COMMIT_AFTER_MS = 500 // a stray second Enter must not commit a fresh round
const TEST_HZ = 440
const TEST_MS = 900
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const PAPER = "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)"

type Heard = "ref" | "mine" | "both"

interface Air {
  ref: boolean
  mine: boolean
  /** bumps on every new note, so the drawing can start over */
  id: number
  /** how long this note rings, for the fading lens */
  ms: number
}

interface Result {
  /** where the string was left, in cents from the reference (+ is sharp) */
  err: number
  points: number
  after: number
}

const QUIET: Air = { ref: false, mine: false, id: 0, ms: 0 }

const reducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// A mouse click should not park focus on a button: space has to stay free
// for "hear it again". Tab still reaches everything.
const keepFocus = (e: MouseEvent) => e.preventDefault()

export default function TunePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [round, setRound] = useState<Round | null>(null)
  const [cents, setCents] = useState(0) // where the string sits against the reference. never shown.
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [errors, setErrors] = useState<number[]>([])
  const [topLevel, setTopLevel] = useState(1)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)

  const [audioOk, setAudioOk] = useState(true)
  const [air, setAir] = useState<Air>(QUIET)
  const [testing, setTesting] = useState(false)
  const [tested, setTested] = useState(false)

  const engine = useRef<Strings | null>(null)
  const timeline = useRef<number[]>([])
  const testTimer = useRef(0)
  const centsRef = useRef(0)
  const airUntil = useRef(0) // performance.now() at which the air falls silent
  const airMine = useRef(false) // whether your own string is part of what is ringing
  const airId = useRef(0)
  const lastHeard = useRef<Heard>("both")
  const roundAt = useRef(0)
  const logged = useRef(false)
  const resultsAt = useRef(0)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setBest(loadBest(BEST_KEY))
    setAudioOk(stringsSupported())
  }, [])

  const clearTimeline = useCallback(() => {
    timeline.current.forEach((id) => window.clearTimeout(id))
    timeline.current = []
  }, [])

  // Stop the clock when the tab is hidden; hand the device back on the way out.
  useEffect(() => {
    const rest = () => {
      clearTimeline()
      window.clearTimeout(testTimer.current)
      engine.current?.suspend()
      airUntil.current = 0
      setAir(QUIET)
      setTesting(false)
    }
    const onHide = () => {
      if (document.hidden) rest()
    }
    document.addEventListener("visibilitychange", onHide)
    window.addEventListener("pagehide", rest)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      window.removeEventListener("pagehide", rest)
      clearTimeline()
      window.clearTimeout(testTimer.current)
      engine.current?.close()
      engine.current = null
    }
  }, [clearTimeline])

  // Only ever called from a click, a drag or a key press.
  const wake = useCallback((): Strings | null => {
    if (!engine.current) engine.current = createStrings()
    if (!engine.current) {
      setAudioOk(false)
      return null
    }
    engine.current.resume()
    return engine.current
  }, [])

  // Put notes in the air and keep the drawing in step with them.
  const schedule = useCallback(
    (eng: Strings, parts: { who: Heard; at: number; ms: number }[]) => {
      clearTimeline()
      const lag = eng.lagMs()
      const push = (ms: number, fn: () => void) => timeline.current.push(window.setTimeout(fn, ms))
      let end = 0
      parts.forEach((part) => {
        const id = ++airId.current
        push(part.at + lag, () =>
          setAir({ ref: part.who !== "mine", mine: part.who !== "ref", id, ms: part.ms }),
        )
        push(part.at + lag + part.ms, () => setAir((a) => (a.id === id ? QUIET : a)))
        end = Math.max(end, part.at + lag + part.ms)
      })
      airUntil.current = performance.now() + end
      airMine.current = parts.some((part) => part.who !== "ref")
    },
    [clearTimeline],
  )

  // One string, or the two together, for as long as this level lets a note ring.
  const hear = useCallback(
    (what: Heard, r: Round) => {
      const eng = wake()
      if (!eng) return
      const spec = levelSpec(r.level)
      eng.hush()
      const note = { delayMs: LEAD_HEAR_MS, ms: spec.sustainMs, level: what === "both" ? BOTH_LEVEL : 1 }
      const notes: Pluck[] = []
      if (what !== "mine") notes.push({ who: "ref", hz: r.refHz, ...note })
      if (what !== "ref") notes.push({ who: "mine", hz: r.refHz * centsToRatio(centsRef.current), ...note })
      eng.pluck(notes, spec.harmonics)
      lastHeard.current = what
      schedule(eng, [{ who: what, at: LEAD_HEAR_MS, ms: spec.sustainMs }])
    },
    [wake, schedule],
  )

  // A new round introduces itself: the reference, then your string.
  const preview = useCallback(
    (r: Round, leadMs: number) => {
      const eng = wake()
      if (!eng) return
      const spec = levelSpec(r.level)
      const ms = Math.min(spec.sustainMs, PREVIEW_MS)
      const second = leadMs + ms + PREVIEW_GAP_MS
      eng.hush()
      eng.pluck(
        [
          { who: "ref", hz: r.refHz, delayMs: leadMs, ms },
          { who: "mine", hz: r.refHz * centsToRatio(centsRef.current), delayMs: second, ms },
        ],
        spec.harmonics,
      )
      lastHeard.current = spec.both ? "both" : "mine"
      schedule(eng, [
        { who: "ref", at: leadMs, ms },
        { who: "mine", at: second, ms },
      ])
    },
    [wake, schedule],
  )

  const testTone = useCallback(() => {
    const eng = wake()
    if (!eng) return
    eng.hush()
    eng.pluck([{ who: "ref", hz: TEST_HZ, delayMs: LEAD_HEAR_MS, ms: TEST_MS }], 8)
    setTested(true)
    setTesting(true)
    window.clearTimeout(testTimer.current)
    testTimer.current = window.setTimeout(() => setTesting(false), LEAD_HEAR_MS + eng.lagMs() + TEST_MS)
  }, [wake])

  const deal = useCallback(
    (r: Round, leadMs: number) => {
      centsRef.current = r.start
      setCents(r.start)
      setRound(r)
      setResult(null)
      setAir(QUIET)
      roundAt.current = performance.now()
      preview(r, leadMs)
    },
    [preview],
  )

  const start = useCallback(() => {
    if (!wake()) return
    window.clearTimeout(testTimer.current)
    setTesting(false)
    setScore(0)
    setIndex(0)
    setErrors([])
    setTopLevel(1)
    setIsNewBest(false)
    logged.current = false
    setStage("playing")
    deal(makeRound(1, null), LEAD_FIRST_MS)
    requestAnimationFrame(() =>
      boardRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }),
    )
  }, [wake, deal])

  // The second half of a double click on the last "next" must not land on
  // "again" and wipe the results before they have been read.
  const restart = useCallback(() => {
    if (performance.now() - resultsAt.current > 600) start()
  }, [start])

  const finish = useCallback(
    (finalScore: number) => {
      clearTimeline()
      engine.current?.hush()
      airUntil.current = 0
      setAir(QUIET)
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

  // Turning a string nobody can hear is no use. Taking hold of the wheel
  // sounds it, and so does turning on after the note has died away: once per
  // touch or turn, never on a loop, and together with the reference unless
  // the string was last heard alone or the level no longer allows it.
  const sing = useCallback(
    (r: Round) => {
      if (airMine.current && performance.now() < airUntil.current) return // it is still ringing
      const both = levelSpec(r.level).both
      hear(lastHeard.current === "mine" || !both ? "mine" : "both", r)
    },
    [hear],
  )

  const grab = useCallback(() => {
    if (!round || result) return
    wake()
    sing(round)
  }, [round, result, wake, sing])

  const turn = useCallback(
    (delta: number) => {
      if (!round || result) return
      const next = Math.min(RANGE, Math.max(-RANGE, centsRef.current + delta))
      if (next === centsRef.current) return
      centsRef.current = next
      setCents(next)
      engine.current?.retune(round.refHz * centsToRatio(next))
      sing(round)
    },
    [round, result, sing],
  )

  const listen = useCallback(
    (what: Heard) => {
      if (stage !== "playing" || !round) return
      // before the answer, "both" is only there while the level offers it
      if (what === "both" && !result && !levelSpec(round.level).both) return
      hear(what, round)
    },
    [stage, round, result, hear],
  )

  const commit = useCallback(() => {
    if (!round || result) return
    if (performance.now() - roundAt.current < COMMIT_AFTER_MS) return
    const err = centsRef.current
    const points = pointsFor(err, round.level)
    const after = nextLevel(round.level, err)
    clearTimeline()
    engine.current?.hush()
    airUntil.current = 0
    setAir(QUIET)
    setResult({ err, points, after })
    setScore((s) => s + points)
    setErrors((e) => [...e, err])
    setTopLevel((l) => Math.max(l, round.level))
    try {
      navigator.vibrate?.(Math.abs(err) <= FULL_WITHIN ? 15 : [30, 40, 30])
    } catch {
      /* no-op */
    }
  }, [round, result, clearTimeline])

  const advance = useCallback(() => {
    if (!result || !round) return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      finish(score)
      return
    }
    setIndex(next)
    deal(makeRound(result.after, round), LEAD_MS)
  }, [result, round, index, score, finish, deal])

  // Keyboard: arrows turn (shift for coarse), 1 2 3 sound the strings, space
  // repeats the last one, Enter commits, moves on, starts or restarts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest("input, textarea, select, [contenteditable='true'], [role='listbox']")) return
      const onControl = !!el?.closest("button, a, summary, [role='button']")
      const key = e.key === " " ? "Space" : e.key
      if (stage === "playing") {
        const dir =
          key === "ArrowRight" || key === "ArrowUp" ? 1 : key === "ArrowLeft" || key === "ArrowDown" ? -1 : 0
        if (dir) {
          e.preventDefault()
          grab()
          turn(dir * (e.shiftKey ? COARSE : FINE))
        } else if (e.code === "Digit1" || e.code === "Numpad1") {
          e.preventDefault()
          if (!e.repeat) listen("ref")
        } else if (e.code === "Digit2" || e.code === "Numpad2") {
          e.preventDefault()
          if (!e.repeat) listen("mine")
        } else if (e.code === "Digit3" || e.code === "Numpad3") {
          e.preventDefault()
          if (!e.repeat) listen("both")
        } else if (key === "Space" && !onControl) {
          e.preventDefault()
          if (!e.repeat) listen(lastHeard.current)
        } else if (key === "Enter" && !onControl) {
          e.preventDefault()
          if (!e.repeat) (result ? advance : commit)()
        }
      } else if ((key === "Enter" || key === "Space") && !onControl) {
        e.preventDefault()
        // a late press meant for the last round must not skip the results
        if (!e.repeat && audioOk && (stage === "intro" || performance.now() - resultsAt.current > 600)) start()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, result, audioOk, grab, turn, listen, commit, advance, start])

  // --- words and numbers ----------------------------------------------

  // 12, but 4.2: one decimal only once it matters.
  const whole = (n: number) => Math.abs(n) >= 9.95
  const num = (n: number) => {
    const s = Math.abs(n) < 0.05 ? "0" : Math.abs(n).toFixed(whole(n) ? 0 : 1)
    return lang === "cs" || lang === "fr" ? s.replace(".", ",") : s
  }
  const unit = (n: number) => {
    const a = Math.abs(n)
    if (lang === "fr") return p(a < 2 ? C.centOne : C.centMany)
    if (a < 0.05) return p(C.centMany)
    if (!whole(n)) return p(C.centDecimal)
    const r = Math.round(a)
    return p(r === 1 ? C.centOne : r < 5 ? C.centFew : C.centMany)
  }
  const amount = (n: number) => `${num(n)} ${unit(n)}`
  const verdict = (err: number) =>
    Math.abs(err) < 0.05 ? p(C.dead) : fill(p(err > 0 ? C.sharp : C.flat), { n: amount(err) })

  const spec = round ? levelSpec(round.level) : null
  const lastRound = index + 1 >= TOTAL_ROUNDS
  const muted = { color: "var(--text-muted)" }
  const display = { fontFamily: "var(--font-display)" }
  const bothOpen = !!spec && (spec.both || !!result)
  const inTune = !!result && Math.abs(result.err) <= FULL_WITHIN
  const tint = result ? (inTune ? GREEN : Math.abs(result.err) >= ZERO_AT ? RED : "var(--ink)") : "var(--ink)"
  const mean = errors.length ? errors.reduce((a, b) => a + Math.abs(b), 0) / errors.length : 0
  const closest = errors.length ? Math.min(...errors.map(Math.abs)) : 0

  const hearButton = (what: Heard, label: string, aria: string, n: number) => {
    const on = what === "both" ? air.ref && air.mine : what === "ref" ? air.ref && !air.mine : air.mine && !air.ref
    return (
      <button
        type="button"
        onClick={() => listen(what)}
        onMouseDown={keepFocus}
        aria-label={aria}
        aria-pressed={on}
        data-hear={what}
        className="relative flex min-h-[52px] touch-manipulation select-none items-center justify-center gap-[8px] px-2 py-1 text-[16px] leading-[1.05] sm:min-h-[60px] sm:gap-[12px] sm:text-[20px]"
        style={{
          ...display,
          background: "color-mix(in srgb, var(--surface-dark) 92%, var(--ink) 8%)",
          border: "1.5px solid var(--ink)",
          color: "var(--ink)",
        }}
      >
        <span
          aria-hidden
          className={`h-[13px] w-[13px] shrink-0 rounded-full transition-transform duration-150 motion-reduce:transition-none sm:h-[16px] sm:w-[16px] ${on ? "motion-safe:scale-125" : ""}`}
          style={{
            border: "1.5px solid var(--ink)",
            background: on ? "var(--ink)" : "transparent",
            filter: "url(#ink-wobble)",
          }}
        />
        <span>{label}</span>
        <span
          aria-hidden
          className="absolute right-[6px] top-[4px] hidden text-[12px] leading-none [@media(hover:hover)]:block"
          style={muted}
        >
          {n}
        </span>
      </button>
    )
  }

  const nudgeButton = (dir: 1 | -1) => (
    <button
      type="button"
      onClick={() => {
        grab()
        turn(dir * NUDGE)
      }}
      onMouseDown={keepFocus}
      aria-label={p(dir === 1 ? C.higherStep : C.lowerStep)}
      aria-disabled={!!result}
      data-nudge={dir}
      className="flex h-[64px] w-[48px] shrink-0 touch-manipulation select-none items-center justify-center text-2xl leading-none"
      style={{
        ...display,
        border: "1.5px solid var(--ink)",
        color: "var(--ink)",
        opacity: result ? 0.35 : 1,
        transition: "opacity 0.2s",
      }}
    >
      <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>
        {dir === 1 ? "›" : "‹"}
      </span>
    </button>
  )

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <div
        ref={boardRef}
        className="relative flex min-h-[560px] w-full scroll-mt-[96px] flex-col lg:scroll-mt-[140px]"
        style={{ minHeight: "clamp(560px, calc(100svh - 180px), 660px)" }}
      >
        {/* The inky frame is its own layer so the wobble never bends the strings. */}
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

        {stage === "playing" && round && spec && (
          <div className="relative flex flex-1 flex-col gap-3 p-[14px] sm:gap-[14px] sm:p-[22px]">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.3em]"
              style={muted}
            >
              <span data-round={index + 1}>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span data-level={round.level}>{p(C.level)} <strong style={{ color: "var(--ink)" }}>{round.level}</strong></span>
              <span data-score={score}>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{score}</strong></span>
            </div>

            {/* the two strings, and after the answer, how far apart they were left */}
            <div
              className="flex min-h-[214px] flex-1 flex-col px-[12px] py-[8px] sm:min-h-[236px] sm:px-[18px]"
              style={{ border: "1.5px solid var(--ink)" }}
            >
              <div className="flex h-[58px] shrink-0 flex-col items-center justify-center gap-[6px] text-center sm:h-[72px] sm:gap-[8px]">
                {result ? (
                  <motion.div
                    key="truth"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col items-center gap-[6px] sm:gap-[8px]"
                  >
                    <div
                      className="whitespace-nowrap text-xl leading-none sm:text-2xl"
                      style={{ ...display, color: tint }}
                      data-verdict={result.err.toFixed(3)}
                    >
                      {inTune && Math.abs(result.err) >= 0.05 ? `${p(C.inTune)} · ` : ""}
                      {verdict(result.err)}
                    </div>
                    <div
                      className="whitespace-nowrap text-[12px] uppercase leading-none tracking-[0.16em] sm:text-[13px] sm:tracking-[0.24em]"
                      style={muted}
                      data-points={result.points}
                    >
                      <strong style={{ color: "var(--ink)" }}>+{result.points}</strong>
                      {!lastRound && result.after !== round.level && ` · ${p(C.level)} ${round.level} → ${result.after}`}
                    </div>
                  </motion.div>
                ) : (
                  <div className="text-[11px] uppercase tracking-[0.2em] sm:text-[13px] sm:tracking-[0.3em]" style={muted}>
                    {p(spec.both ? C.prompt : C.promptAlone)}
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-center gap-1 sm:gap-2">
                <StringRow label={p(C.reference)} on={air.ref} id={air.id} ms={air.ms} />
                <StringRow label={p(C.yours)} on={air.mine} id={air.id} ms={air.ms} />
              </div>

              <div className="flex h-[62px] shrink-0 flex-col justify-end sm:h-[68px]">
                {result && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
                    <Gauge marks={[result.err]} flat={p(C.gaugeFlat)} sharp={p(C.gaugeSharp)} />
                  </motion.div>
                )}
              </div>
            </div>

            <div className={`grid gap-2 ${bothOpen ? "grid-cols-3" : "grid-cols-2"}`}>
              {hearButton("ref", p(C.reference), p(C.hearReference), 1)}
              {hearButton("mine", p(C.yours), p(C.hearYours), 2)}
              {bothOpen && hearButton("both", p(C.both), p(C.hearBoth), 3)}
            </div>

            <div>
              <div className="flex items-stretch gap-2">
                {nudgeButton(-1)}
                <Wheel
                  px={(cents - round.start) / round.sens}
                  phase={round.phase}
                  frozen={!!result}
                  label={p(C.wheel)}
                  onGrab={grab}
                  onDrag={(dx) => turn(dx * round.sens)}
                />
                {nudgeButton(1)}
              </div>
              <div
                className="mt-1 flex justify-between px-[58px] text-[10px] uppercase leading-none tracking-[0.2em] sm:text-[11px]"
                style={muted}
                aria-hidden
              >
                <span>{p(C.lower)}</span>
                <span>{p(C.higher)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={result ? advance : commit}
              onMouseDown={keepFocus}
              aria-label={p(result ? (lastRound ? C.resultsKey : C.nextKey) : C.commitKey)}
              data-act={result ? "next" : "commit"}
              className="flex min-h-[52px] w-full touch-manipulation select-none items-center justify-center gap-[10px] px-4 py-1 text-[17px] leading-[1.05] sm:min-h-[60px] sm:text-[21px]"
              style={{
                ...display,
                background: "var(--ink)",
                border: "1.5px solid var(--ink)",
                color: "var(--ink-inverse)",
              }}
            >
              <span>{result ? (lastRound ? t("game.results") : t("game.next")) : p(C.commit)}</span>
              <span aria-hidden>{result ? "→" : "✓"}</span>
            </button>

            <div className="sr-only" role="status" aria-live="polite">
              {result && `${inTune ? `${p(C.inTune)}. ` : ""}${verdict(result.err)}. +${result.points}.`}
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
              <span>{fill(p(C.average), { n: amount(mean) })}</span>
              <span>{fill(p(C.closest), { n: amount(closest) })}</span>
            </div>
            <div className="w-full max-w-[460px]">
              <Gauge marks={errors} flat={p(C.gaugeFlat)} sharp={p(C.gaugeSharp)} />
              <p className="mt-[10px] text-[14px] sm:text-[17px]" style={{ ...muted, ...display, lineHeight: 1.35 }}>
                {p(C.rounds)} · {fill(p(C.topLevel), { n: topLevel, m: MAX_LEVEL })}
              </p>
            </div>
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

// --- a string -----------------------------------------------------------
//
// At rest a straight line between two pegs. While it sounds, the blur of a
// vibrating string: a lens that slowly narrows as the note dies away. Both
// strings are drawn the same, whatever their pitch: the drawing says which
// one is ringing and nothing else.

function StringRow({ label, on, id, ms }: { label: string; on: boolean; id: number; ms: number }) {
  const still = useReducedMotion()
  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <div
        className="w-[74px] shrink-0 truncate text-right text-[11px] uppercase leading-none tracking-[0.12em] sm:w-[104px] sm:text-[12px] sm:tracking-[0.2em]"
        style={{ color: on ? "var(--ink)" : "var(--text-muted)" }}
      >
        {label}
      </div>
      <div aria-hidden className="relative h-[36px] min-w-0 flex-1 sm:h-[42px]">
        <div className="absolute inset-x-[5px] top-1/2 h-[1.5px] -translate-y-1/2" style={{ background: "var(--ink)", opacity: on ? 0.35 : 0.9 }} />
        {on && (
          <motion.svg
            key={id}
            viewBox="0 0 300 36"
            preserveAspectRatio="none"
            className="absolute inset-x-[5px] top-0 h-full"
            style={{ width: "calc(100% - 10px)", transformOrigin: "50% 50%" }}
            initial={{ scaleY: 1 }}
            animate={{ scaleY: still ? 1 : 0.4 }}
            transition={{ duration: still ? 0 : ms / 1000, ease: "easeOut" }}
          >
            <path
              d="M 0 18 Q 150 2 300 18 Q 150 34 0 18 Z"
              fill="color-mix(in srgb, var(--ink) 14%, transparent)"
              stroke="var(--ink)"
              strokeWidth={1.3}
              vectorEffect="non-scaling-stroke"
            />
          </motion.svg>
        )}
        {[0, 1].map((i) => (
          <div
            key={i}
            className={`absolute top-1/2 h-[10px] w-[10px] -translate-y-1/2 rounded-full ${i === 0 ? "left-0" : "right-0"}`}
            style={{ background: PAPER, border: "1.5px solid var(--ink)", filter: "url(#ink-wobble)" }}
          />
        ))}
      </div>
    </div>
  )
}

// --- the wheel ----------------------------------------------------------
//
// A knurled thumbwheel seen edge-on. Its ridges are laid round a cylinder,
// so they bunch up and fade towards the rim, and the surface under the
// finger moves exactly as far as the finger does. There is no mark on it
// and no end stop to feel for.

const RIDGE = Math.PI / 21 // the angle between two ridges
const RIDGES = Array.from({ length: 23 }, (_, i) => i - 11)

function Wheel({
  px,
  phase,
  frozen,
  label,
  onGrab,
  onDrag,
}: {
  px: number
  phase: number
  frozen: boolean
  label: string
  onGrab: () => void
  onDrag: (dx: number) => void
}) {
  const ref = useRef<HTMLDivElement | null>(null)
  const last = useRef<number | null>(null)
  const [radius, setRadius] = useState(150)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setRadius(Math.max(60, el.getBoundingClientRect().width / 2))
    measure()
    if (typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const drop = () => {
    last.current = null
    setHeld(false)
  }
  useEffect(() => {
    if (!frozen) return
    last.current = null
    setHeld(false)
  }, [frozen])

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (frozen || (e.pointerType === "mouse" && e.button !== 0)) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      /* no-op */
    }
    last.current = e.clientX
    setHeld(true)
    onGrab()
  }
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (last.current === null || frozen) return
    const dx = e.clientX - last.current
    last.current = e.clientX
    if (dx) onDrag(dx)
  }

  const angle = phase + px / radius
  const base = ((angle % RIDGE) + RIDGE) % RIDGE

  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      data-wheel
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      onLostPointerCapture={drop}
      className="relative h-[64px] min-w-0 flex-1 select-none overflow-hidden"
      style={{
        border: "1.5px solid var(--ink)",
        background: "color-mix(in srgb, var(--surface-dark) 88%, var(--ink) 12%)",
        touchAction: "pan-y",
        cursor: frozen ? "default" : held ? "grabbing" : "grab",
        opacity: frozen ? 0.4 : 1,
        boxShadow: held ? "0 0 0 4px color-mix(in srgb, var(--ink) 16%, transparent)" : "none",
        transition: "opacity 0.2s, box-shadow 0.15s",
      }}
    >
      {RIDGES.map((i) => {
        const th = base + i * RIDGE
        if (Math.abs(th) >= Math.PI / 2 - 0.03) return null
        return (
          <div
            key={i}
            className="absolute inset-y-[7px] w-[1.5px] -translate-x-1/2"
            style={{
              left: `${50 + 50 * Math.sin(th)}%`,
              background: "var(--ink)",
              opacity: 0.12 + 0.78 * Math.cos(th),
            }}
          />
        )
      })}
      {/* the curve of the wheel: darker towards both rims */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, color-mix(in srgb, var(--ink) 26%, transparent), transparent 26%, transparent 74%, color-mix(in srgb, var(--ink) 26%, transparent))",
        }}
      />
    </div>
  )
}

// --- the gauge ----------------------------------------------------------
//
// Thirty cents either side of in tune, a tick every five. The green band
// is the two cents that earn full marks. Each mark is one committed string;
// one that was left further out than the gauge reaches sits on the end.

const G_W = 300
const G_MID = G_W / 2
const G_PER_CENT = (G_MID - 12) / ZERO_AT
const gx = (c: number) => G_MID + Math.max(-ZERO_AT, Math.min(ZERO_AT, c)) * G_PER_CENT

function Gauge({ marks, flat, sharp }: { marks: number[]; flat: string; sharp: string }) {
  const single = marks.length === 1
  return (
    <div aria-hidden className="mx-auto w-full max-w-[460px]">
      <svg viewBox={`0 0 ${G_W} 34`} className="block h-auto w-full" style={{ overflow: "visible" }}>
        <rect
          x={gx(-FULL_WITHIN)}
          y={9}
          width={gx(FULL_WITHIN) - gx(-FULL_WITHIN)}
          height={18}
          fill={GREEN}
          opacity={0.45}
        />
        <line x1={gx(-ZERO_AT)} y1={18} x2={gx(ZERO_AT)} y2={18} stroke="var(--ink)" strokeWidth={1.2} />
        {Array.from({ length: 13 }, (_, i) => (i - 6) * 5).map((c) => {
          const h = c === 0 ? 11 : c % 10 === 0 ? 6.5 : 3.5
          return (
            <line
              key={c}
              x1={gx(c)}
              y1={18 - h}
              x2={gx(c)}
              y2={18 + h}
              stroke="var(--ink)"
              strokeWidth={c === 0 ? 1.5 : 1}
              opacity={c === 0 ? 1 : 0.65}
            />
          )
        })}
        {marks.map((m, i) => {
          const out = Math.abs(m) >= ZERO_AT
          const color = Math.abs(m) <= FULL_WITHIN ? GREEN : out ? RED : "var(--ink)"
          return (
            <g key={i}>
              <circle
                cx={gx(m)}
                cy={18}
                r={single ? 5.5 : 4}
                fill={color}
                stroke={PAPER}
                strokeWidth={1.3}
                opacity={single ? 1 : 0.9}
              />
              {out && single && (
                <path
                  d={`M ${gx(m) + Math.sign(m) * 9} 14 l ${Math.sign(m) * 4} 4 l ${-Math.sign(m) * 4} 4`}
                  fill="none"
                  stroke={RED}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </g>
          )
        })}
      </svg>
      <div
        className="mt-[2px] flex justify-between text-[10px] uppercase leading-none tracking-[0.18em] sm:text-[11px]"
        style={{ color: "var(--text-muted)" }}
      >
        <span>{flat}</span>
        <span>0</span>
        <span>{sharp}</span>
      </div>
    </div>
  )
}
