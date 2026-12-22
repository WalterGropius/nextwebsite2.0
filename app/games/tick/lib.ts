// The arithmetic of /games/tick: which durations a run asks for, how a hold
// is scored, and what the errors say about the player's clock.

export const ROUNDS = 6
/** an error this small still earns the full round */
export const FULL_WITHIN = 0.03
/** an error this large earns nothing */
export const ZERO_AT = 0.3
export const ROUND_MAX = 100
/** mean signed error beyond which the clock is called fast or slow */
export const LEAN = 0.04
/** a press shorter than this is a tap, not a hold */
export const MIN_HOLD_MS = 400

// One duration from each band, in whole seconds: 3 to 13 across a run.
const BANDS: [number, number][] = [
  [3, 4],
  [5, 6],
  [7, 8],
  [9, 10],
  [11, 12],
  [13, 13],
]

/** Six targets in seconds: shuffled, opening with a short one, never simply rising. */
export function makeRun(rng: () => number = Math.random): number[] {
  const run = BANDS.map(([a, b]) => a + Math.floor(rng() * (b - a + 1)))
  for (let i = run.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[run[i], run[j]] = [run[j], run[i]]
  }
  const short = run.findIndex((s) => s <= 6)
  ;[run[0], run[short]] = [run[short], run[0]]
  if (run.every((s, i) => i === 0 || s > run[i - 1])) {
    const n = run.length
    ;[run[n - 2], run[n - 1]] = [run[n - 1], run[n - 2]]
  }
  return run
}

/** Signed relative error: -0.1 is ten percent early, +0.1 ten percent late. */
export const errorOf = (targetS: number, heldMs: number) => heldMs / (targetS * 1000) - 1

/** Full marks within three percent, falling in a straight line to zero at thirty. */
export function pointsFor(err: number): number {
  const part = (ZERO_AT - Math.abs(err)) / (ZERO_AT - FULL_WITHIN)
  return Math.round(ROUND_MAX * Math.min(1, Math.max(0, part)))
}

/** A hold this long closes itself: three times the target, or twelve seconds over. */
export const limitMs = (targetS: number) => Math.max(targetS * 3, targetS + 12) * 1000

export type Lean = "fast" | "slow" | "even"

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

/** Letting go early on average means the inner clock runs fast, and the other way round. */
export function leanOf(errors: number[]): Lean {
  const m = mean(errors)
  return m < -LEAN ? "fast" : m > LEAN ? "slow" : "even"
}

// What tries to throw the count: nothing at first, then digits flashing at
// an irregular rate, then a count that runs at the wrong speed.
export type Distraction = "none" | "digits" | "count"
export const distractionAt = (index: number): Distraction => (index < 3 ? "none" : index === 3 ? "digits" : "count")
