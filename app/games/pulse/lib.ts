// Pulse — the timing maths, kept apart from the page so it can be read and
// checked on its own. Nothing in here touches the DOM or the audio.
//
// The one rule everything follows: a tap is only ever compared with the
// player's own previous tap, never with the audio clock. Speaker, bluetooth
// and touchscreen latency shift every tap by the same amount, so they drop
// out of an interval. The clock is used for one thing only, deciding which
// tap sat on the last click, and that has half a beat of slack either way.

export const COUNT_IN = 4
export const SILENT_BEATS = [8, 8, 12, 12, 16] as const
export const TOTAL_ROUNDS = SILENT_BEATS.length
export const MAX_TOTAL = TOTAL_ROUNDS * 100
export const DEBOUNCE_MS = 120 // a second tap this soon is a bounce, not a beat
export const TIMEOUT_PERIODS = 2.5 // this long without a tap and the round is called off

const TEMPO_MIN = 60
const TEMPO_MAX = 150

// Score shape. Both factors are bell curves, so small errors cost little and
// big ones cost nearly everything: 1% off is 98, 2% is 94, 5% is 68, 10% is 21.
const TEMPO_SIGMA = 8 // % tempo error at which the tempo factor has fallen to 1/e
const STEADY_FREE = 2.5 // % of a beat of wobble that costs nothing: keyboards and touchscreens jitter about this much by themselves
const STEADY_SIGMA = 8 // % of a beat beyond that at which the steadiness factor has fallen to 1/e

// "dead on" means closer than the measurement can honestly resolve.
export const ON_TEMPO = 0.5 // %

export type MarkKind = "countin" | "anchor" | "hit" | "extra"

export interface Mark {
  t: number // performance.now() time of the tap
  beat: number | null // grid beat it was paired with (0..3 are the clicks), null if unpaired
  kind: MarkKind
}

export interface Track {
  origin: number // time of beat 0 on the grid the taps are drawn against
  marks: Mark[]
  intervals: number[] // gaps between consecutive taps that span exactly one beat, ms
  hits: boolean[] // one per silent beat: did a tap land on it
  reached: number // silent beats played so far, by the player's own count
  extras: number // taps squeezed in between beats
  anchored: boolean // did a tap sit on the last click
}

export interface RoundResult extends Track {
  bpm: number
  period: number // ms
  beats: number // silent beats asked for
  complete: boolean // false when the player stopped and the round timed out
  missed: number // silent beats with no tap on them
  mean: number | null // mean clean interval, ms
  error: number | null // tempo error, %: negative is rushing, positive is dragging
  sd: number | null // steadiness: standard deviation of the clean intervals, ms
  score: number // 0..100
}

export type Verdict = "rush" | "drag" | "on" | "mixed" | "none"

export interface Summary {
  total: number
  verdict: Verdict
  tendency: number // signed mean tempo error over the session, %
  spread: number // mean size of the tempo error, ignoring its direction, %
  wobble: number | null // mean steadiness, ms
}

function shuffle<T>(a: readonly T[]): T[] {
  const r = a.slice()
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}

// One tempo from each fifth of the range, so every session spans slow to
// fast, ordered so that neighbouring rounds never come from neighbouring
// fifths: two rounds in a row are always at least 22 bpm apart.
export function pickTempos(): number[] {
  const width = (TEMPO_MAX - TEMPO_MIN) / TOTAL_ROUNDS
  const bands = Array.from({ length: TOTAL_ROUNDS }, (_, i) => i)
  let order = bands
  do {
    order = shuffle(bands)
  } while (order.some((b, i) => i > 0 && Math.abs(b - order[i - 1]) < 2))
  return order.map((b) => {
    const lo = TEMPO_MIN + b * width + 2
    const hi = TEMPO_MIN + (b + 1) * width - 2
    return Math.round(lo + Math.random() * (hi - lo))
  })
}

// Pair taps with beats. `t0` is when the first click was heard, as near as
// the clock mapping can tell; it only decides which tap is the anchor (the
// one on the last click) and where a late starter joins in. From there on,
// each tap is placed by its distance from the tap before it: about one
// period is the next beat, about two means a beat was skipped, well under
// one is an extra tap that is set aside.
export function track(taps: number[], t0: number, period: number, beats: number): Track {
  const last = COUNT_IN - 1
  const boundary = t0 + (last + 0.5) * period // halfway between the last click and the first silent beat
  const marks: Mark[] = []
  const intervals: number[] = []
  const hits: boolean[] = new Array(beats).fill(false)
  let extras = 0
  let anchored = false
  let origin = t0
  let ref: { t: number; beat: number } | null = null

  const lastBefore = taps.filter((t) => t < boundary).length - 1
  taps.forEach((t, i) => {
    if (t < boundary) {
      // count-in taps are kept for the picture; only the one on the last click matters
      const isAnchor = i === lastBefore && t >= boundary - period
      if (isAnchor) {
        ref = { t, beat: last }
        anchored = true
        origin = t - last * period
      }
      marks.push({ t, beat: isAnchor ? last : null, kind: isAnchor ? "anchor" : "countin" })
      return
    }
    if (!ref) {
      const beat = Math.max(COUNT_IN, Math.round((t - t0) / period))
      ref = { t, beat }
      origin = t - beat * period
    } else {
      const gap = t - ref.t
      const steps = Math.round(gap / period)
      if (steps < 1) {
        extras++
        marks.push({ t, beat: null, kind: "extra" })
        return
      }
      if (steps === 1) intervals.push(gap)
      ref = { t, beat: ref.beat + steps }
    }
    marks.push({ t, beat: ref.beat, kind: "hit" })
    const s = ref.beat - COUNT_IN
    if (s < beats) hits[s] = true
  })

  const end = ref as { t: number; beat: number } | null
  return { origin, marks, intervals, hits, reached: end ? Math.max(0, end.beat - last) : 0, extras, anchored }
}

export function quality(errorPct: number, wobblePct: number): number {
  const tempo = Math.exp(-((errorPct / TEMPO_SIGMA) ** 2))
  const steady = Math.exp(-((Math.max(0, wobblePct - STEADY_FREE) / STEADY_SIGMA) ** 2))
  return tempo * steady
}

// Tempo error is the mean clean interval against the period. Steadiness is
// the sample standard deviation of those intervals; it is scored as a share
// of the beat (so slow tempos are not punished for being slow) but shown in
// ms. Beats with no clean interval behind them (skipped, crowded by an extra
// tap, or never played) take their share off the score.
export function analyse(taps: number[], t0: number, bpm: number, beats: number, complete: boolean): RoundResult {
  const period = 60000 / bpm
  const tr = track(taps, t0, period, beats)
  const n = tr.intervals.length
  const missed = tr.hits.filter((h) => !h).length
  let mean: number | null = null
  let error: number | null = null
  let sd: number | null = null
  let score = 0
  if (n >= 2) {
    const m = tr.intervals.reduce((a, b) => a + b, 0) / n
    const s = Math.sqrt(tr.intervals.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1))
    mean = m
    sd = s
    error = (m / period - 1) * 100
    const possible = tr.anchored ? beats : beats - 1
    const share = Math.min(1, Math.max(0, (n - tr.extras) / possible))
    score = Math.round(100 * quality(error, (s / period) * 100) * share)
  }
  return { ...tr, bpm, period, beats, complete, missed, mean, error, sd, score }
}

// The session's tendency, weighted by how many intervals each round gave.
// A direction is only named when the rounds mostly agree on it; if the
// errors are sizeable but cancel out, that is "mixed", not "dead on".
export function summarise(rounds: RoundResult[]): Summary {
  const total = rounds.reduce((a, r) => a + r.score, 0)
  let w = 0
  let signed = 0
  let size = 0
  let wob = 0
  for (const r of rounds) {
    if (r.error === null || r.sd === null) continue
    const n = r.intervals.length
    w += n
    signed += n * r.error
    size += n * Math.abs(r.error)
    wob += n * r.sd
  }
  if (w === 0) return { total, verdict: "none", tendency: 0, spread: 0, wobble: null }
  const tendency = signed / w
  const spread = size / w
  const lean = Math.abs(tendency)
  const verdict: Verdict =
    lean >= ON_TEMPO && lean >= spread / 2 ? (tendency < 0 ? "rush" : "drag") : spread < 3 * ON_TEMPO ? "on" : "mixed"
  return { total, verdict, tendency, spread, wobble: wob / w }
}
