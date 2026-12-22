// The rules of /games/tune, kept apart from the page so they can be read
// (and tested) without any audio or React around them.
//
// Each round has a reference string and one of your own that starts some
// cents away from it. You turn yours until the two agree and commit; the
// score falls with the distance that is left. Do well and the next round
// is dealt from a harder level: another register, a shorter note, a plainer
// tone with fewer harmonics to beat against, and at the top the two
// strings can no longer be sounded together.

export const TOTAL_ROUNDS = 8

/** Full marks inside this many cents, nothing from ZERO_AT outwards. */
export const FULL_WITHIN = 2
export const ZERO_AT = 30

/** How far the string can be turned either side of the reference, in cents. */
export const RANGE = 150

/** One arrow press, and one with shift held, in cents. */
export const FINE = 0.5
export const COARSE = 5
/** One tap on a nudge button. */
export const NUDGE = 1

/** A round this close moves you up a level; one this far off moves you down. */
export const UP_WITHIN = 6
export const DOWN_BEYOND = 15

export interface Level {
  /** where the reference may land, in Hz: one of these bands is picked */
  bands: [number, number][]
  /** partials in the tone: 1 is a plain sine */
  harmonics: number
  /** how long a string rings when it is sounded, in ms */
  sustainMs: number
  /** how far out your string starts, in cents (either side) */
  start: [number, number]
  /** whether the two strings may be sounded together */
  both: boolean
}

export const LEVELS: Level[] = [
  { bands: [[262, 392]], harmonics: 8, sustainMs: 6000, start: [25, 45], both: true },
  { bands: [[330, 660]], harmonics: 8, sustainMs: 4000, start: [20, 40], both: true },
  { bands: [[131, 196], [523, 784]], harmonics: 4, sustainMs: 3000, start: [18, 38], both: true },
  { bands: [[147, 880]], harmonics: 2, sustainMs: 2200, start: [15, 35], both: true },
  { bands: [[220, 880]], harmonics: 1, sustainMs: 1600, start: [12, 30], both: true },
  { bands: [[220, 880]], harmonics: 1, sustainMs: 1200, start: [10, 28], both: false },
]
export const MAX_LEVEL = LEVELS.length

// The wheel has no scale. How far a pixel of drag turns the string changes
// from round to round, so neither its position nor a remembered distance
// says anything about where "in tune" is.
const SENS_LOW = 0.15 // cents per pixel
const SENS_HIGH = 0.22
const MIN_JUMP = 200 // cents between one round's reference and the next one's

export interface Round {
  level: number
  /** the reference string, in Hz */
  refHz: number
  /** where your string starts, in cents from the reference (+ is sharp) */
  start: number
  /** cents per pixel of drag, this round */
  sens: number
  /** how the ridges of the wheel happen to sit at the start, in radians */
  phase: number
}

/** An interval in cents as a frequency ratio. 1200 cents double the frequency. */
export const centsToRatio = (cents: number) => Math.pow(2, cents / 1200)
export const ratioToCents = (ratio: number) => 1200 * Math.log2(ratio)

export const levelSpec = (level: number): Level => LEVELS[Math.min(MAX_LEVEL, Math.max(1, level)) - 1]

/** 1 inside FULL_WITHIN cents, 0 from ZERO_AT on, a curve that drops fast in between. */
export function closeness(err: number): number {
  const e = Math.abs(err)
  if (e <= FULL_WITHIN) return 1
  if (e >= ZERO_AT) return 0
  return Math.pow((ZERO_AT - e) / (ZERO_AT - FULL_WITHIN), 1.5)
}

export const maxPoints = (level: number) => 10 * (level + 4)
export const pointsFor = (err: number, level: number) => Math.round(closeness(err) * maxPoints(level))

export function nextLevel(level: number, err: number): number {
  const e = Math.abs(err)
  if (e <= UP_WITHIN) return Math.min(MAX_LEVEL, level + 1)
  if (e > DOWN_BEYOND) return Math.max(1, level - 1)
  return level
}

export function makeRound(level: number, prev: Round | null, rnd: () => number = Math.random): Round {
  const spec = levelSpec(level)
  const pitch = () => {
    const [lo, hi] = spec.bands[Math.floor(rnd() * spec.bands.length)]
    return lo * Math.pow(hi / lo, rnd())
  }
  let refHz = pitch()
  // land away from the last reference, so the old pitch is no help
  for (let i = 0; prev && i < 12 && Math.abs(ratioToCents(refHz / prev.refHz)) < MIN_JUMP; i++) refHz = pitch()
  const size = spec.start[0] + rnd() * (spec.start[1] - spec.start[0])
  return {
    level: Math.min(MAX_LEVEL, Math.max(1, level)),
    refHz,
    start: (rnd() < 0.5 ? -1 : 1) * size,
    sens: SENS_LOW + rnd() * (SENS_HIGH - SENS_LOW),
    phase: rnd() * Math.PI * 2,
  }
}
