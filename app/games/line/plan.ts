// The eight strokes of /games/line: where the two dots go, and what each
// stroke takes away. Everything is in sheet units, 0..1 across the square
// sheet, as in the brush.

export const TOTAL = 8
/** the stroke has to start this close to the full dot */
export const START_R = 0.075
/** a brush that has been down this long has run dry */
export const DRY_MS = 3000

export interface Task {
  ax: number // the full dot: start here
  ay: number
  bx: number // the ring: end here
  by: number
  hide: boolean // the ring goes the moment the stroke starts
  fade: boolean // the ink fades behind the brush
}

interface Step {
  len: number
  lo: number // angle off the horizontal, degrees
  hi: number
  hide?: boolean
  fade?: boolean
}

// Longer and steeper as it goes: a level stroke is the easy one, a steep
// diagonal the hard one. Then the ring hides, then the ink fades, then both.
const STEPS: Step[] = [
  { len: 0.42, lo: 0, hi: 8 },
  { len: 0.48, lo: 82, hi: 90 },
  { len: 0.56, lo: 18, hi: 32 },
  { len: 0.64, lo: 55, hi: 70 },
  { len: 0.6, lo: 25, hi: 50, hide: true },
  { len: 0.72, lo: 52, hi: 74, hide: true },
  { len: 0.62, lo: 20, hi: 65, fade: true },
  { len: 0.74, lo: 50, hi: 75, hide: true, fade: true },
]

const MARGIN = 0.12

export function makeTask(i: number, rng: () => number = Math.random): Task {
  const s = STEPS[Math.min(Math.max(i, 0), STEPS.length - 1)]
  const rad = ((s.lo + rng() * (s.hi - s.lo)) * Math.PI) / 180
  // any of the four ways the stroke can lean, in either direction
  const dx = Math.cos(rad) * s.len * (rng() < 0.5 ? -1 : 1)
  const dy = Math.sin(rad) * s.len * (rng() < 0.5 ? -1 : 1)
  const w = Math.abs(dx)
  const h = Math.abs(dy)
  const x = MARGIN + rng() * (1 - 2 * MARGIN - w)
  const y = MARGIN + rng() * (1 - 2 * MARGIN - h)
  const ax = dx >= 0 ? x : x + w
  const ay = dy >= 0 ? y : y + h
  return { ax, ay, bx: ax + dx, by: ay + dy, hide: !!s.hide, fade: !!s.fade }
}

export const makeTasks = (rng: () => number = Math.random): Task[] => STEPS.map((_, i) => makeTask(i, rng))
