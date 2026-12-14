// The rules of /games/interval, kept apart from the page so they can be
// read (and tested) without any audio or React around them.
//
// An interval is counted in semitones, 1 (minor second) to 12 (octave).
// A run starts with three wide, easy ones in play. Every hit lets one more
// in, every miss sends the newest one back out: the same staircase the
// colour drills use, pointed at a growing set instead of a shrinking gap.

/** The order intervals come into play: octave, fifth and major third first. */
export const UNLOCK_ORDER = [12, 7, 4, 3, 5, 2, 1, 9, 8, 6, 10, 11] as const
export const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
export const START_SIZE = 3
export const MAX_SIZE = UNLOCK_ORDER.length
export const TOTAL_ROUNDS = 12

/** Descending pairs join once this many intervals are in play, and both notes together later still. */
export const DOWN_FROM = 5
export const TOGETHER_FROM = 8

export const POINTS_PER_LEVEL = 10
export const FIRST_LISTEN_BONUS = 5

// The lower note of a pair lands on a real key between G3 and G4, so the
// upper one never climbs past G5.
const LOW_MIDI = 55
const HIGH_MIDI = 67

export type Mode = "up" | "down" | "together"

export interface Round {
  /** MIDI number of the lower note */
  low: number
  /** size of the interval in semitones, 1 to 12 */
  semis: number
  mode: Mode
}

export const midiHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

/** The intervals in play for a set of this size. */
export const setOf = (size: number): number[] =>
  UNLOCK_ORDER.slice(0, Math.min(MAX_SIZE, Math.max(START_SIZE, size)))

export const levelOf = (size: number) => Math.max(1, size - (START_SIZE - 1))

export const grow = (size: number) => Math.min(MAX_SIZE, size + 1)
export const shrink = (size: number) => Math.max(START_SIZE, size - 1)

export const pointsFor = (size: number, replayed: boolean) =>
  POINTS_PER_LEVEL * levelOf(size) + (replayed ? 0 : FIRST_LISTEN_BONUS)

/** The two notes in the order they are played (for "together": lower first). */
export function notesOf(r: Round): [number, number] {
  const a = midiHz(r.low)
  const b = midiHz(r.low + r.semis)
  return r.mode === "down" ? [b, a] : [a, b]
}

function modeFor(size: number, rnd: () => number): Mode {
  const x = rnd()
  if (size >= TOGETHER_FROM) return x < 0.4 ? "up" : x < 0.7 ? "down" : "together"
  if (size >= DOWN_FROM) return x < 0.55 ? "up" : "down"
  return "up"
}

/**
 * Deal the next pair. An interval that has only just come into play is
 * favoured, so it gets heard while it is news; the one just asked is
 * unlikely to come straight back.
 */
export function makeRound(
  size: number,
  prev: Round | null,
  fresh: number | null,
  rnd: () => number = Math.random,
): Round {
  const set = setOf(size)
  const weights = set.map((s) => (s === fresh ? 3 : prev && s === prev.semis ? 0.35 : 1))
  let x = rnd() * weights.reduce((a, b) => a + b, 0)
  let semis = set[set.length - 1]
  for (let i = 0; i < set.length; i++) {
    x -= weights[i]
    if (x < 0) {
      semis = set[i]
      break
    }
  }
  const span = HIGH_MIDI - LOW_MIDI + 1
  let low = LOW_MIDI + Math.floor(rnd() * span)
  // never the same starting note twice running: no anchoring on the last pair
  for (let i = 0; prev && i < 8 && Math.abs(low - prev.low) < 2; i++) {
    low = LOW_MIDI + Math.floor(rnd() * span)
  }
  return { low, semis, mode: modeFor(size, rnd) }
}
