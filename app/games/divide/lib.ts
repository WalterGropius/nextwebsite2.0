// Pure helpers for /games/divide — no React, no DOM, so the page only
// draws what this deals and a node script can check the sums.
//
// A round is one straight line on a plain 100 × 100 sheet and a place to
// cut it, given as a share of its length measured from the end with the
// dot. The line's length and place on the sheet change every round, so
// neither the sheet's edges nor its middle say anything about the answer.

export const TOTAL_ROUNDS = 10
export const MAX_LEVEL = 6
export const SHEET = 100

const UP_AT = 3 // an error this small (% of the length) moves a level up
const DOWN_AT = 7 // one this big moves a level down
const FULL = 100 // points for a perfect cut…
const ZERO_AT = 10 // …falling to nothing at this many % off
const EDGE = 8 // the line's ends keep this far from the sheet's edge
const PHI = (Math.sqrt(5) - 1) / 2 // 0.618…

export interface Pt {
  x: number
  y: number
}

// "frac": n/d of the way from the dot. "long" / "short": the golden
// section, with the longer or the shorter part at the dot.
export interface Target {
  kind: "frac" | "long" | "short"
  n: number
  d: number
  at: number // 0…1 along the line from the dot
}

export interface Round {
  level: number
  target: Target
  from: Pt // the end with the dot
  to: Pt
  dir: Pt // unit vector, from → to
  length: number
  start: number // where the cut sits when the round is dealt, 0…1
  ms: number // time limit, 0 = none
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const one = <T>(list: T[]): T => list[Math.floor(Math.random() * list.length)]
const frac = (n: number, d: number): Target => ({ kind: "frac", n, d, at: n / d })

// Three shelves of targets, each harder to see than the last.
const EASY = [frac(1, 2), frac(1, 3), frac(2, 3), frac(1, 4), frac(3, 4)]
const FIFTHS = [frac(1, 5), frac(2, 5), frac(3, 5), frac(4, 5), frac(1, 6), frac(5, 6)]
const FINE: Target[] = [
  frac(1, 7),
  frac(2, 7),
  frac(3, 7),
  frac(4, 7),
  frac(5, 7),
  frac(6, 7),
  frac(3, 8),
  frac(5, 8),
  frac(7, 8),
  { kind: "long", n: 0, d: 0, at: PHI },
  { kind: "long", n: 0, d: 0, at: PHI }, // twice: it's the one worth learning
  { kind: "short", n: 0, d: 0, at: 1 - PHI },
]

// What each level asks for: first harder fractions, then the line leaves
// the horizontal, then the clock starts.
function poolOf(level: number): Target[] {
  if (level <= 0) return EASY
  if (level === 1) return [...EASY, ...FIFTHS, ...FIFTHS]
  if (level === 2) return [...FIFTHS, ...FINE]
  return [...EASY, ...FIFTHS, ...FINE, ...FINE]
}

// Direction of the line, in degrees (screen coordinates, y down).
function headingOf(level: number): number {
  if (level <= 0) return 0 // dot on the left
  if (level <= 2) return one([0, 180])
  if (level === 3) return one([90, 270, 90, 270, 0, 180])
  // tilted: anywhere, but clearly off both axes
  return one([0, 90, 180, 270]) + rnd(12, 78)
}

const limitOf = (level: number) => (level >= 6 ? 5000 : level === 5 ? 8000 : 0)

const same = (a: Target, b: Target | null) => !!b && Math.abs(a.at - b.at) < 1e-9

export function makeRound(level: number, prev: Target | null = null): Round {
  const pool = poolOf(level)
  let target = one(pool)
  for (let i = 0; i < 12 && same(target, prev); i++) target = one(pool)

  const heading = (headingOf(level) * Math.PI) / 180
  const dir = { x: Math.cos(heading), y: Math.sin(heading) }
  const length = rnd(44, 68)
  // half the line's extent each way, and so how far its middle may wander
  const hx = (Math.abs(dir.x) * length) / 2
  const hy = (Math.abs(dir.y) * length) / 2
  const cx = rnd(EDGE + hx, SHEET - EDGE - hx)
  const cy = rnd(EDGE + hy, SHEET - EDGE - hy)
  const from = { x: cx - (dir.x * length) / 2, y: cy - (dir.y * length) / 2 }
  const to = { x: cx + (dir.x * length) / 2, y: cy + (dir.y * length) / 2 }

  // The cut starts somewhere that is no hint: never the middle by default,
  // never within 15% of the answer.
  let start = rnd(0.06, 0.94)
  for (let i = 0; i < 40 && Math.abs(start - target.at) < 0.15; i++) start = rnd(0.06, 0.94)

  return { level, target, from, to, dir, length, start, ms: limitOf(level) }
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

// A point on the line, `at` of the way from the dot.
export const pointAt = (r: Round, at: number): Pt => ({
  x: r.from.x + r.dir.x * r.length * at,
  y: r.from.y + r.dir.y * r.length * at,
})

// Where a point on the sheet falls along the line (not clamped).
export const project = (r: Round, p: Pt) => ((p.x - r.from.x) * r.dir.x + (p.y - r.from.y) * r.dir.y) / r.length

// How far off a cut is, in % of the line's length.
export const errorOf = (r: Round, at: number) => Math.abs(at - r.target.at) * 100

// 100 for a perfect cut, nothing from 10% off, a tenth more per level.
export const scoreOf = (err: number, level: number) =>
  Math.round(Math.max(0, FULL * (1 - err / ZERO_AT)) * (1 + level / 10))

export const nextLevel = (level: number, err: number) =>
  err <= UP_AT ? Math.min(MAX_LEVEL, level + 1) : err > DOWN_AT ? Math.max(0, level - 1) : level
