"use client"

// Pulse — keep the beat when the click goes away.
//
// A synthesized click counts in four beats at a random tempo, then stops.
// The player keeps tapping (pad or space bar) for 8 to 16 more beats; the
// round ends on the last of them, or 2.5 beats after they give up. Then
// the timeline shows where the beats fell and where the taps did.
//
// Two clocks are in play. Clicks are queued on the AudioContext clock by a
// lookahead scheduler, so their spacing is sample-accurate whatever the
// main thread is up to. Taps are stamped on the performance.now() clock.
// The two meet once per round, to time the visual pulse and to tell which
// tap sat on the last click. The score never crosses between them: it is
// built from the gaps between the player's own taps (see lib.ts).

import { useCallback, useEffect, useRef, useState } from "react"
import { GameShell } from "@/components/game-shell"
import { logRun } from "@/lib/trainer"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { C, fill } from "./copy"
import {
  COUNT_IN,
  DEBOUNCE_MS,
  MAX_TOTAL,
  ON_TEMPO,
  SILENT_BEATS,
  TIMEOUT_PERIODS,
  TOTAL_ROUNDS,
  analyse,
  pickTempos,
  summarise,
  track,
  type RoundResult,
} from "./lib"

const LEAD_MS = 800 // a breath between pressing start and the first click
const LOOKAHEAD_MS = 25 // how often the click scheduler wakes up
const AHEAD_S = 0.12 // how far ahead of the audio clock it queues clicks
const RESUME_WAIT_MS = 1000 // if the audio has not woken by then, play the round without it
const ARM_BEATS = 1.5 // after a round ends, "next" stays inert this many beats: one tap too many must not skip the reveal
const ARM_MIN_MS = 700
const ARM_MAX_MS = 1500
const FRAME_LEAD_MS = 8 // show the pulse half a frame early rather than up to a frame late
const MASTER_GAIN = 0.35
const BEST_KEY = "pulse.best"
const GREEN = "#3a9d4e"
const AMBER = "#c08a2c"
const RED = "#ee4a44"

type Stage = "intro" | "playing" | "results"
type Phase = "ready" | "countin" | "silent" | "reveal"

interface Live {
  t0: number // when the first click is heard, on the performance.now() clock
  bpm: number
  period: number // ms
  beats: number
  taps: number[]
  lastTap: number
  shown: number // last count-in beat the pulse has shown
  silent: boolean
}

const scoreColor = (s: number) => (s >= 85 ? GREEN : s >= 55 ? AMBER : RED)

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

function reducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
  } catch {
    return false
  }
}

// The strip and the timeline are drawn in px; wider screens get a larger cut.
function useWide(): boolean {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)")
    const read = () => setWide(mq.matches)
    read()
    mq.addEventListener("change", read)
    return () => mq.removeEventListener("change", read)
  }, [])
  return wide
}

// Prefer the event's own timestamp: it is taken when the input arrived, not
// when this handler got round to running. Fall back to "now" if the engine
// hands out something that is not on the performance.now() clock.
function stamp(e: { timeStamp: number }): number {
  const now = performance.now()
  const ts = e.timeStamp
  return ts > 0 && ts <= now && now - ts < 1000 ? ts : now
}

// --- audio -------------------------------------------------------

type AudioCtor = typeof AudioContext

function audioCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

// One click: a short sine blip with a 3 ms attack and a fast decay. The
// first beat of the count-in is a fifth higher and a little louder.
function blip(ctx: AudioContext, out: AudioNode, at: number, accent: boolean) {
  const osc = ctx.createOscillator()
  const env = ctx.createGain()
  osc.type = "sine"
  osc.frequency.setValueAtTime(accent ? 1320 : 880, at)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(accent ? 1 : 0.65, at + 0.003)
  env.gain.exponentialRampToValueAtTime(0.001, at + 0.055)
  osc.connect(env)
  env.connect(out)
  osc.start(at)
  osc.stop(at + 0.07)
  osc.onended = () => {
    osc.disconnect()
    env.disconnect()
  }
}

// Lookahead scheduler. A coarse timer wakes every 25 ms and queues, on the
// AudioContext clock, whichever clicks fall due within the next 120 ms. The
// timer may run late; the clicks cannot. Returns a function that stops it.
function scheduleClicks(ctx: AudioContext, out: AudioNode, firstAt: number, periodS: number, count: number) {
  let k = 0
  let id = 0
  const pump = () => {
    while (k < count && firstAt + k * periodS < ctx.currentTime + AHEAD_S) {
      blip(ctx, out, firstAt + k * periodS, k === 0)
      k++
    }
    if (k >= count) window.clearInterval(id)
  }
  id = window.setInterval(pump, LOOKAHEAD_MS)
  pump()
  return () => {
    k = count
    window.clearInterval(id)
  }
}

// How long after the audio clock says "now" the sound leaves the speaker,
// as far as the browser will say. Only used to line the visual pulse up
// with what is heard.
function outputLag(ctx: AudioContext): number {
  const s = (ctx.outputLatency || 0) + (ctx.baseLatency || 0)
  return Number.isFinite(s) ? Math.min(300, Math.max(0, s * 1000)) : 0
}

// --- page --------------------------------------------------------

export default function PulsePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)
  const num = (v: number, digits = 1) => {
    const s = v.toFixed(digits)
    return lang === "cs" || lang === "fr" ? s.replace(".", ",") : s
  }
  const ms = (v: number) => num(v, v >= 10 ? 0 : 1)
  const wide = useWide()

  const [stage, setStage] = useState<Stage>("intro")
  const [phase, setPhase] = useState<Phase>("ready")
  const [index, setIndex] = useState(0)
  const [tempos, setTempos] = useState<number[]>([])
  const [beat, setBeat] = useState(-1) // count-in beat the pulse is on, -1 before the first click
  const [hits, setHits] = useState<boolean[]>([])
  const [reached, setReached] = useState(0)
  const [tapN, setTapN] = useState(0)
  const [results, setResults] = useState<RoundResult[]>([])
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)
  const [soundOff, setSoundOff] = useState(false)
  const [armed, setArmed] = useState(false) // is "next" live yet

  const boardRef = useRef<HTMLDivElement | null>(null)
  const numRef = useRef<HTMLSpanElement | null>(null)
  const flashRef = useRef<HTMLSpanElement | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)
  const outRef = useRef<GainNode | null>(null)
  const liveRef = useRef<Live | null>(null)
  const rafRef = useRef(0)
  const stopClicksRef = useRef<(() => void) | null>(null)
  const runRef = useRef(0)
  const armRef = useRef(0)

  useEffect(() => {
    setBest(loadBest())
    if (!audioCtor()) setSoundOff(true)
  }, [])

  // Leaving the page: stop the loop and the scheduler, close the audio.
  useEffect(
    () => () => {
      runRef.current++
      liveRef.current = null
      cancelAnimationFrame(rafRef.current)
      window.clearTimeout(armRef.current)
      stopClicksRef.current?.()
      const ctx = ctxRef.current
      ctxRef.current = null
      outRef.current = null
      if (ctx && ctx.state !== "closed") ctx.close().catch(() => {})
    },
    [],
  )

  // Called straight from a click or key press, so that creating and resuming
  // the context counts as the user's gesture. Resolves to null when there is
  // no Web Audio, or it will not wake up.
  const ensureAudio = useCallback(async (): Promise<AudioContext | null> => {
    const Ctor = audioCtor()
    if (!Ctor) return null
    try {
      if (!ctxRef.current || ctxRef.current.state === "closed") {
        const made = new Ctor()
        const out = made.createGain()
        out.gain.value = MASTER_GAIN
        out.connect(made.destination)
        ctxRef.current = made
        outRef.current = out
      }
      const ctx = ctxRef.current
      if (ctx.state !== "running") {
        await Promise.race([ctx.resume(), new Promise((r) => window.setTimeout(r, RESUME_WAIT_MS))])
      }
      return ctx.state === "running" ? ctx : null
    } catch {
      return null
    }
  }, [])

  const finishRound = useCallback((complete: boolean) => {
    const L = liveRef.current
    if (!L) return
    liveRef.current = null
    cancelAnimationFrame(rafRef.current)
    stopClicksRef.current?.()
    const res = analyse(L.taps, L.t0, L.bpm, L.beats, complete)
    setResults((r) => [...r, res])
    setPhase("reveal")
    setArmed(false)
    window.clearTimeout(armRef.current)
    armRef.current = window.setTimeout(
      () => setArmed(true),
      Math.min(ARM_MAX_MS, Math.max(ARM_MIN_MS, ARM_BEATS * L.period)),
    )
  }, [])

  // The visual pulse is written straight to the DOM: it has to land on this
  // frame, not whenever React next gets round to rendering. Both spans are
  // rendered empty and never given React children, so this is theirs alone.
  const pulse = useCallback((b: number, period: number) => {
    const digit = b < 0 ? "" : String(b + 1)
    if (numRef.current) numRef.current.textContent = digit
    const flash = flashRef.current
    if (!flash || b < 0) return
    flash.textContent = digit
    const duration = Math.round(Math.min(260, 0.45 * period))
    if (typeof flash.animate === "function") {
      flash.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: "ease-out" })
    } else {
      flash.style.opacity = "1"
      window.setTimeout(() => {
        flash.style.opacity = "0"
      }, duration / 2)
    }
  }, [])

  // One frame loop per round: moves the visual pulse through the count-in,
  // flips to the silent stretch, and calls the round off if the taps stop.
  const loop = useCallback(
    function frame() {
      const L = liveRef.current
      if (!L) return
      const now = performance.now()
      const b = Math.min(COUNT_IN - 1, Math.floor((now + FRAME_LEAD_MS - L.t0) / L.period))
      if (b > L.shown) {
        L.shown = b
        pulse(b, L.period)
        setBeat(b)
        setPhase("countin")
      }
      if (!L.silent && now >= L.t0 + (COUNT_IN - 0.5) * L.period) {
        L.silent = true
        pulse(-1, L.period) // the click is gone, and so is its square's number
        setPhase("silent")
      }
      const quietFor = now - Math.max(L.lastTap, L.t0 + (COUNT_IN - 1) * L.period)
      if (quietFor > TIMEOUT_PERIODS * L.period) {
        finishRound(false)
        return
      }
      rafRef.current = requestAnimationFrame(frame)
    },
    [finishRound, pulse],
  )

  const startRound = useCallback(
    async (i: number, bpm: number) => {
      const run = ++runRef.current
      liveRef.current = null
      cancelAnimationFrame(rafRef.current)
      stopClicksRef.current?.()
      setIndex(i)
      setPhase("ready")
      setBeat(-1)
      setHits(new Array(SILENT_BEATS[i]).fill(false))
      setReached(0)
      setTapN(0)

      const ctx = await ensureAudio()
      if (run !== runRef.current) return // left the page, or started over, while the audio woke up
      setSoundOff(!ctx)

      const period = 60000 / bpm
      let t0 = performance.now() + LEAD_MS
      if (ctx && outRef.current) {
        const firstAt = ctx.currentTime + LEAD_MS / 1000
        t0 += outputLag(ctx)
        stopClicksRef.current = scheduleClicks(ctx, outRef.current, firstAt, period / 1000, COUNT_IN)
      }
      liveRef.current = {
        t0,
        bpm,
        period,
        beats: SILENT_BEATS[i],
        taps: [],
        lastTap: -Infinity,
        shown: -1,
        silent: false,
      }
      rafRef.current = requestAnimationFrame(loop)
    },
    [ensureAudio, loop],
  )

  const start = useCallback(() => {
    const picked = pickTempos()
    setTempos(picked)
    setResults([])
    setIsNewBest(false)
    setStage("playing")
    startRound(0, picked[0])
    requestAnimationFrame(() =>
      boardRef.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }),
    )
  }, [startRound])

  const next = useCallback(() => {
    if (stage !== "playing" || phase !== "reveal" || !armed) return
    const n = index + 1
    if (n < TOTAL_ROUNDS) {
      startRound(n, tempos[n])
      return
    }
    const total = results.reduce((a, r) => a + r.score, 0)
    const prev = loadBest()
    if (total > prev) {
      saveBest(total)
      setBest(total)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun("pulse", total)
    setStage("results")
  }, [stage, phase, armed, index, tempos, results, startRound])

  const tap = useCallback(
    (ts: number) => {
      const L = liveRef.current
      if (!L) return
      if (ts - L.lastTap < DEBOUNCE_MS) return // a bounce, or a double tap
      L.lastTap = ts
      setTapN((n) => n + 1)
      if (ts < L.t0 - L.period / 2) return // before the first click: nothing to keep time with yet
      L.taps.push(ts)
      const tr = track(L.taps, L.t0, L.period, L.beats)
      setHits(tr.hits)
      setReached(tr.reached)
      if (tr.reached >= L.beats) finishRound(true)
    },
    [finishRound],
  )

  // Keyboard. In a live round the space bar is the drum, wherever focus is,
  // and it never scrolls the page. After a round only Enter moves on, so a
  // tap that arrives one beat late cannot skip the reveal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const space = e.key === " " || e.code === "Space"
      const enter = e.key === "Enter"
      if (!space && !enter) return
      const el = e.target as HTMLElement | null
      if (el?.closest?.("input, textarea, select, [contenteditable='true']")) return
      const live = stage === "playing" && phase !== "reveal"
      if (live) {
        if (!space) return
        e.preventDefault()
        if (!e.repeat) tap(stamp(e))
        return
      }
      if (el?.closest?.("button, a, [role='button']")) return // let a focused control do its own thing
      e.preventDefault()
      if (e.repeat) return
      if (stage !== "playing") start()
      else if (enter) next()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [stage, phase, tap, next, start])

  const onPad = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return
    e.preventDefault()
    tap(stamp(e.nativeEvent))
  }

  const verdictOf = (r: RoundResult) =>
    r.error === null
      ? p(C.none)
      : Math.abs(r.error) < ON_TEMPO
        ? p(C.on)
        : fill(p(r.error < 0 ? C.roundRush : C.roundDrag), { n: num(Math.abs(r.error)) })

  const muted = { color: "var(--text-muted)" }
  const display = "var(--font-display)"
  const total = results.reduce((a, r) => a + r.score, 0)
  const last = results[results.length - 1]
  const live = stage === "playing" && phase !== "reveal"
  const status = phase === "ready" ? p(C.listen) : phase === "countin" ? p(C.along) : p(C.keep)
  const sum = stage === "results" ? summarise(results) : null

  const keyHint = (txt: string) => (
    <div className="hidden text-[12px] uppercase tracking-[0.2em] [@media(hover:hover)]:block" style={muted}>
      {txt}
    </div>
  )

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={boardRef}
        data-phase={stage === "playing" ? phase : stage}
        className="relative flex w-full scroll-mt-[96px] flex-col lg:scroll-mt-[140px]"
        style={{
          minHeight: "max(480px, min(76dvh, 620px))",
          background: "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)",
        }}
      >
        {/* the inky frame is decorative and sits on its own layer, so the wobble never touches the pad or the timeline */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-30"
          style={{ border: "1.5px solid var(--ink)", filter: "url(#ink-wobble)" }}
        />

        {stage === "intro" && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center sm:p-8">
            <p className="max-w-lg text-base sm:text-lg" style={{ ...muted, fontFamily: display }}>
              {p(C.intro)}
            </p>
            <button onClick={start} className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
            </button>
            <p className="max-w-md text-[13px] leading-snug sm:text-[14px]" style={muted}>
              {p(soundOff ? C.noAudio : C.soundHint)}
            </p>
            {best > 0 && (
              <div className="text-[12px] uppercase tracking-[0.3em]" style={muted}>
                {p(C.best)} <strong style={{ color: "var(--ink)" }}>{best}</strong>
              </div>
            )}
            {keyHint(p(C.keysStart))}
          </div>
        )}

        {stage === "playing" && (
          <div className="relative flex flex-1 flex-col gap-3 p-3 sm:gap-4 sm:p-5">
            <div
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.3em]"
              style={muted}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>{t("game.score")} <strong style={{ color: "var(--ink)" }}>{total}</strong></span>
            </div>

            {live && (
              <>
                <Strip beat={beat} hits={hits} reached={reached} wide={wide} />

                <button
                  type="button"
                  aria-label={p(C.padLabel)}
                  onPointerDown={onPad}
                  onMouseDown={(e) => e.preventDefault()} // a mouse tap should not pull focus onto the pad
                  onContextMenu={(e) => e.preventDefault()}
                  className="pulse-pad relative flex min-h-[250px] flex-1 flex-col items-center justify-center gap-4 px-3 py-5"
                  style={{
                    touchAction: "manipulation",
                    border: "1.5px solid var(--ink)",
                    background: "color-mix(in srgb, var(--surface-dark) 90%, var(--ink) 10%)",
                    color: "var(--ink)",
                  }}
                >
                  {/* your own tap, acknowledged: an inked edge that fades */}
                  {tapN > 0 && <span key={tapN} aria-hidden className="pulse-ring pointer-events-none absolute inset-0" />}

                  {/* the visual pulse: a square that inks in on every click, and stands empty once the click is gone */}
                  <span
                    aria-hidden
                    className="relative flex items-center justify-center"
                    style={{
                      width: 104,
                      height: 104,
                      fontFamily: display,
                      fontSize: 58,
                      lineHeight: 1,
                      border:
                        phase === "silent"
                          ? "1.5px dashed color-mix(in srgb, var(--ink) 40%, transparent)"
                          : "1.5px solid var(--ink)",
                    }}
                  >
                    <span ref={numRef} />
                    <span
                      ref={flashRef}
                      className="absolute flex items-center justify-center"
                      style={{ inset: -1.5, background: "var(--ink)", color: "var(--surface-dark)", opacity: 0 }}
                    />
                  </span>

                  <span className="text-[22px] leading-tight sm:text-[28px]" style={{ fontFamily: display }}>
                    {status}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.2em]" style={muted}>
                    {p(C.padHint)}
                  </span>
                </button>

                {soundOff && (
                  <p className="text-center text-[12px] leading-snug sm:text-[13px]" style={muted}>
                    {p(C.noAudio)}
                  </p>
                )}
              </>
            )}

            {phase === "reveal" && last && (
              <div className="pulse-rise flex flex-1 flex-col items-center justify-center gap-3 text-center sm:gap-4">
                <div
                  className="text-[26px] leading-none sm:text-[34px]"
                  style={{ fontFamily: display, color: scoreColor(last.score) }}
                >
                  {last.complete ? verdictOf(last) : p(C.stopped)}{" "}
                  <span style={{ ...muted, fontSize: "0.62em" }}>+{last.score}</span>
                </div>

                <Timeline r={last} wide={wide} label={p(C.timeline)} click={p(C.click)} silence={p(C.silence)} />

                <div className="text-[13px] leading-snug sm:text-[14px]" style={muted}>
                  {!last.complete && `${verdictOf(last)} · `}
                  {last.mean !== null && last.sd !== null ? (
                    <>
                      {fill(p(C.tempos), { a: last.bpm, b: num(60000 / last.mean) })}
                      {" · "}
                      {fill(p(C.wobble), { n: ms(last.sd) })}
                    </>
                  ) : (
                    fill(p(C.bpm), { n: last.bpm })
                  )}
                  {last.complete && last.missed > 0 && ` · ${fill(p(C.missed), { n: last.missed })}`}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px]" style={muted}>
                  <Legend label={p(C.legendBeat)} kind="beat" />
                  <Legend label={p(C.legendTap)} kind="tap" />
                  <Legend label={p(C.legendDrift)} kind="drift" />
                </div>

                <button
                  onClick={next}
                  disabled={!armed}
                  className="btn-primary"
                  style={{ opacity: armed ? 1 : 0.35, transition: "opacity 0.2s" }}
                >
                  <span>{index + 1 >= TOTAL_ROUNDS ? t("game.results") : t("game.next")}</span>
                  <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
                </button>
                {keyHint(p(C.keysNext))}
              </div>
            )}
          </div>
        )}

        {stage === "results" && sum && (
          <div className="relative flex flex-1 flex-col items-center justify-center gap-4 px-5 py-8 text-center sm:gap-5 sm:p-8">
            <div className="text-xs uppercase tracking-[0.3em]" style={muted}>
              {t("game.final")}
            </div>

            {/* the line to remember: which way you lean, in a musician's words */}
            <div
              className="text-[clamp(30px,8.5vw,66px)] leading-[0.95] [text-wrap:balance]"
              style={{ fontFamily: display, color: "var(--ink)" }}
            >
              {sum.verdict === "none"
                ? p(C.none)
                : sum.verdict === "on"
                  ? p(C.on)
                  : sum.verdict === "mixed"
                    ? fill(p(C.mixed), { n: num(sum.spread) })
                    : fill(p(sum.verdict === "rush" ? C.rush : C.drag), { n: num(Math.abs(sum.tendency)) })}
            </div>
            {sum.wobble !== null && (
              <div className="text-[18px] leading-tight sm:text-[24px]" style={{ ...muted, fontFamily: display }}>
                {fill(p(C.avgWobble), { n: ms(sum.wobble) })}
              </div>
            )}

            <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-[14px]" style={muted}>
              <strong className="text-[40px] leading-none" style={{ fontFamily: display, color: "var(--ink)" }}>
                {sum.total}
              </strong>
              <span>{t("game.outOf").replace("{n}", String(MAX_TOTAL))}</span>
              <span className="uppercase tracking-[0.2em]" style={isNewBest ? { color: GREEN } : undefined}>
                {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
              </span>
            </div>

            <div className="w-full max-w-md">
              <div className="mb-1 text-left text-[12px] uppercase tracking-[0.25em]" style={muted}>
                {p(C.recap)}
              </div>
              <ul className="flex flex-col">
                {results.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 py-1.5 text-left text-[13px] leading-snug"
                    style={{ ...muted, borderTop: "1px solid color-mix(in srgb, var(--ink) 25%, transparent)" }}
                  >
                    <span className="w-4 shrink-0">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      {fill(p(C.bpm), { n: r.bpm })}
                      {" · "}
                      {verdictOf(r)}
                      {r.sd !== null && ` · ${fill(p(C.wobble), { n: ms(r.sd) })}`}
                      {!r.complete && ` · ${p(C.stopped)}`}
                    </span>
                    <strong className="shrink-0 text-[18px]" style={{ color: scoreColor(r.score), fontFamily: display }}>
                      {r.score}
                    </strong>
                  </li>
                ))}
              </ul>
            </div>

            <button onClick={start} className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
            {keyHint(p(C.keysAgain))}
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {stage !== "playing" ? "" : phase === "reveal" && last ? `${verdictOf(last)}, ${last.score}` : status}
      </p>
    </GameShell>
  )
}

// --- the strip above the pad -------------------------------------

// Four boxes for the clicks, then one hairline per silent beat. Clicks ink
// their box; your taps ink the hairlines. Evenly spaced on purpose: it shows
// how far there is to go and nothing about the tempo.
function Strip({ beat, hits, reached, wide }: { beat: number; hits: boolean[]; reached: number; wide: boolean }) {
  const w = wide ? 13 : 9
  const h = wide ? 21 : 15
  const basis = `0 1 ${w}px`
  return (
    <div aria-hidden className="flex items-end justify-center" style={{ gap: wide ? 5 : 3, height: h + 7 }}>
      {Array.from({ length: COUNT_IN }, (_, k) => (
        <span
          key={k}
          style={{
            flex: basis,
            height: k === 0 ? h + 7 : h, // the accented first click stands taller
            border: "1.5px solid var(--ink)",
            background: beat >= k ? "var(--ink)" : "transparent",
          }}
        />
      ))}
      <span style={{ flex: "0 1 6px" }} />
      {hits.map((hit, j) => {
        const skipped = !hit && j < reached
        return (
          <span key={j} className="flex justify-center" style={{ flex: basis, height: h }}>
            <span
              style={{
                width: hit ? (wide ? 4 : 3) : 1,
                height: "100%",
                background: skipped ? RED : "var(--ink)",
                opacity: hit || skipped ? 1 : 0.4,
              }}
            />
          </span>
        )
      })}
    </div>
  )
}

// --- the timeline ------------------------------------------------

const TL_LEFT = -0.7 // beats shown before the first click
const TL_SIZE = {
  narrow: { h: 116, font: 11, tickTop: 20, tickBottom: 58, tapTop: 74, tapBottom: 108, nib: 1.8, head: 5 },
  wide: { h: 158, font: 13, tickTop: 26, tickBottom: 80, tapTop: 102, tapBottom: 148, nib: 2.4, head: 7 },
}

// Thin ticks are the beat: the four clicks (with a head), then where the
// beats would have fallen had the tempo been held. Ink marks are the taps.
// The grid is hung on the player's own tap on the last click, so what the
// picture shows is drift, not latency: marks creeping left of their ticks
// are rushing, marks sliding right are dragging. A red line ties each tap
// to its beat and leans the way the tap is off.
function Timeline({
  r, wide, label, click, silence,
}: {
  r: RoundResult
  wide: boolean
  label: string
  click: string
  silence: string
}) {
  const z = wide ? TL_SIZE.wide : TL_SIZE.narrow
  const lastBeat = COUNT_IN - 1 + r.beats
  const at = (time: number) => (time - r.origin) / r.period
  const marks = r.marks.filter((m) => at(m.t) > TL_LEFT)
  const right = Math.max(lastBeat, ...marks.map((m) => at(m.t))) + 0.7
  const x = (u: number) => `${(1.5 + ((u - TL_LEFT) / (right - TL_LEFT)) * 97).toFixed(2)}%`
  const text = { fill: "var(--text-muted)", fontSize: z.font, letterSpacing: "0.08em" }

  return (
    <svg role="img" aria-label={label} width="100%" height={z.h} className="block" style={{ overflow: "visible" }}>
      <text x={x(-0.3)} y={z.font} style={text}>{click}</text>
      <text x={x(COUNT_IN - 0.3)} y={z.font} style={text}>{silence}</text>

      {Array.from({ length: lastBeat + 1 }, (_, k) => {
        const sounded = k < COUNT_IN
        return (
          <g key={k}>
            <line
              x1={x(k)}
              x2={x(k)}
              y1={z.tickTop}
              y2={z.tickBottom}
              stroke="var(--ink)"
              strokeWidth={sounded ? 1.5 : 1}
              opacity={sounded ? 1 : 0.55}
            />
            {sounded && (
              <line x1={x(k)} x2={x(k)} y1={z.tickTop} y2={z.tickTop + z.head} stroke="var(--ink)" strokeWidth={z.head} />
            )}
          </g>
        )
      })}

      {marks.map((m, i) => {
        const judged = m.kind === "anchor" || m.kind === "hit"
        const paired = judged && m.beat !== null && m.beat <= lastBeat
        const bottom = z.tapBottom - ((i * 5) % 7) // uneven like pen strokes; the x is exact
        return (
          <g key={i} className="pulse-ink" style={{ animationDelay: `${i * 22}ms` }}>
            {paired && (
              <line
                x1={x(m.beat as number)}
                y1={z.tickBottom}
                x2={x(at(m.t))}
                y2={z.tapTop}
                stroke={`var(--vermilion, ${RED})`}
                strokeWidth={1.25}
              />
            )}
            {/* a nested svg lets a px-sized stroke sit at a % position; taps that were not judged are drawn faint */}
            <svg x={x(at(m.t))} y={0} style={{ overflow: "visible" }}>
              <path
                d={`M${-z.nib},${z.tapTop} L${z.nib},${z.tapTop} L0.7,${bottom} L-0.7,${bottom} Z`}
                fill="var(--ink)"
                fillOpacity={judged ? 1 : 0.35}
              />
            </svg>
          </g>
        )
      })}
    </svg>
  )
}

function Legend({ label, kind }: { label: string; kind: "beat" | "tap" | "drift" }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg aria-hidden width={10} height={14} style={{ overflow: "visible" }}>
        {kind === "beat" && <line x1={5} x2={5} y1={0} y2={14} stroke="var(--ink)" strokeWidth={1} opacity={0.55} />}
        {kind === "tap" && <path d="M3.2,0 L6.8,0 L5.7,14 L4.3,14 Z" fill="var(--ink)" />}
        {kind === "drift" && <line x1={8} y1={1} x2={2} y2={13} stroke={`var(--vermilion, ${RED})`} strokeWidth={1.25} />}
      </svg>
      {label}
    </span>
  )
}

const CSS = `
.pulse-pad{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;cursor:pointer;outline:none}
.pulse-pad:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.pulse-ring{box-shadow:inset 0 0 0 6px var(--ink);animation:pulse-fade 150ms ease-out both}
.pulse-rise{animation:pulse-rise 280ms ease-out both}
.pulse-ink{animation:pulse-ink 160ms ease-out both}
@keyframes pulse-fade{from{opacity:1}to{opacity:0}}
@keyframes pulse-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes pulse-ink{from{opacity:0}to{opacity:1}}
/* the flash on each click and the ring on each tap are the game; the rest is garnish */
@media (prefers-reduced-motion: reduce){.pulse-rise,.pulse-ink{animation:none}}
`
