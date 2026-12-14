// Rotate — shapes, chirality and rounds. Pure: no DOM, no React.
//
// A shape is a set of unit squares on a grid (a polyomino). Only chiral
// shapes are dealt: ones whose mirror image cannot be turned back onto
// them by a quarter turn. With an achiral shape "same" and "mirrored"
// would look alike and the question would have no answer.

export type Cell = readonly [number, number]

export interface Level {
  cells: number // squares in the shape
  free: boolean // any angle, not just quarter turns
  tilt: boolean // the left shape is tilted too, so no edge is upright
  ms: number // time allowed
}

export interface Round {
  level: number // 1-based
  cells: Cell[]
  base: number // degrees the left shape is turned
  turn: number // degrees the right shape is turned on top of that
  mirrored: boolean
}

export interface Point {
  x: number
  y: number
}

export interface Outline {
  d: string // one closed path, centred on the origin
  points: Point[] // its corners, in drawing order
  r: number // distance of the farthest corner from the origin
}

export const TOTAL_ROUNDS = 14

export const LEVELS: readonly Level[] = [
  { cells: 4, free: false, tilt: false, ms: 9000 },
  { cells: 5, free: false, tilt: false, ms: 8000 },
  { cells: 5, free: true, tilt: false, ms: 7500 },
  { cells: 6, free: true, tilt: false, ms: 7000 },
  { cells: 6, free: true, tilt: true, ms: 6500 },
  { cells: 7, free: true, tilt: true, ms: 6000 },
  { cells: 7, free: true, tilt: true, ms: 5200 },
  { cells: 8, free: true, tilt: true, ms: 4600 },
]

export const MAX_LEVEL = LEVELS.length
export const POINTS_PER_LEVEL = 10
export const SPEED_BONUS = 5

type Rnd = () => number

/** Shift to the origin and sort, so equal shapes compare equal. */
export function normalize(cells: readonly Cell[]): Cell[] {
  let minX = Infinity
  let minY = Infinity
  for (const [x, y] of cells) {
    if (x < minX) minX = x
    if (y < minY) minY = y
  }
  return cells
    .map(([x, y]) => [x - minX, y - minY] as const)
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

export const keyOf = (cells: readonly Cell[]) =>
  normalize(cells)
    .map(([x, y]) => `${x},${y}`)
    .join(" ")

/** A quarter turn. */
export const rot90 = (cells: readonly Cell[]): Cell[] => cells.map(([x, y]) => [-y, x] as const)

/** The mirror image (left and right swapped). */
export const mirrorCells = (cells: readonly Cell[]): Cell[] => cells.map(([x, y]) => [-x, y] as const)

/** The keys of the shape in its four quarter-turn positions. */
export function rotationKeys(cells: readonly Cell[]): Set<string> {
  const keys = new Set<string>()
  let cur: Cell[] = cells.slice()
  for (let i = 0; i < 4; i++) {
    keys.add(keyOf(cur))
    cur = rot90(cur)
  }
  return keys
}

/** True when no turn of the shape equals its mirror image. */
export const isChiral = (cells: readonly Cell[]) => !rotationKeys(cells).has(keyOf(mirrorCells(cells)))

/** True when the two shapes are the same up to quarter turns (never a flip). */
export const sameUpToRotation = (a: readonly Cell[], b: readonly Cell[]) => rotationKeys(a).has(keyOf(b))

/**
 * True when two squares touch only at a corner. Such shapes have an outline
 * that crosses itself, and they read as two shapes rather than one.
 */
export function hasPinch(cells: readonly Cell[]): boolean {
  const has = new Set(cells.map(([x, y]) => `${x},${y}`))
  for (const [x, y] of cells) {
    for (const dx of [-1, 1]) {
      if (has.has(`${x + dx},${y + 1}`) && !has.has(`${x + dx},${y}`) && !has.has(`${x},${y + 1}`)) return true
    }
  }
  return false
}

/** True when the shape encloses an empty square. */
export function hasHole(cells: readonly Cell[]): boolean {
  const norm = normalize(cells)
  const w = Math.max(...norm.map((c) => c[0])) + 3
  const h = Math.max(...norm.map((c) => c[1])) + 3
  const full = new Set(norm.map(([x, y]) => `${x + 1},${y + 1}`))
  const seen = new Set<string>(["0,0"])
  const stack: [number, number][] = [[0, 0]]
  while (stack.length) {
    const [x, y] = stack.pop()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx
      const ny = y + dy
      const k = `${nx},${ny}`
      if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen.has(k) || full.has(k)) continue
      seen.add(k)
      stack.push([nx, ny])
    }
  }
  return seen.size + full.size !== w * h
}

const span = (cells: readonly Cell[]) => {
  const norm = normalize(cells)
  return Math.max(Math.max(...norm.map((c) => c[0])), Math.max(...norm.map((c) => c[1]))) + 1
}

// The longest side a shape of k squares may have: keeps them compact enough
// to read at a glance, and rules out near-sticks.
const maxSpan = (k: number) => (k <= 4 ? 3 : k === 5 ? 4 : 5)

/** Grow a random connected shape of k squares, one neighbour at a time. */
export function grow(k: number, rnd: Rnd = Math.random): Cell[] {
  const cells: Cell[] = [[0, 0]]
  const has = new Set(["0,0"])
  while (cells.length < k) {
    const [x, y] = cells[Math.floor(rnd() * cells.length)]
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(rnd() * 4)]
    const key = `${x + dx},${y + dy}`
    if (has.has(key)) continue
    has.add(key)
    cells.push([x + dx, y + dy])
  }
  return cells
}

// Used only if the random search somehow comes up empty.
const FALLBACK: Record<number, Cell[]> = {
  4: [[0, 0], [0, 1], [0, 2], [1, 2]],
  5: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  6: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 3]],
  7: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [3, 2], [3, 3]],
  8: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [3, 2], [3, 3], [2, 1]],
}

export const acceptable = (cells: readonly Cell[]) =>
  isChiral(cells) && !hasPinch(cells) && !hasHole(cells) && span(cells) <= maxSpan(cells.length)

/** A chiral, compact, single-outline shape of k squares. */
export function makeShape(k: number, rnd: Rnd = Math.random): Cell[] {
  for (let tries = 0; tries < 400; tries++) {
    const cells = grow(k, rnd)
    if (acceptable(cells)) return normalize(cells)
  }
  return normalize(FALLBACK[Math.max(4, Math.min(8, k))])
}

/**
 * The outline of the shape as one closed path, centred on the mean of its
 * square centres. Every square contributes its four edges, clockwise on
 * screen; edges shared by two squares cancel; what is left chains into a
 * single loop (the shape has no pinches and no holes).
 */
export function outline(cells: readonly Cell[]): Outline {
  const edges = new Map<string, [number, number, number, number]>()
  const add = (x1: number, y1: number, x2: number, y2: number) => {
    const back = `${x2},${y2}>${x1},${y1}`
    if (edges.has(back)) edges.delete(back)
    else edges.set(`${x1},${y1}>${x2},${y2}`, [x1, y1, x2, y2])
  }
  for (const [x, y] of cells) {
    add(x, y, x + 1, y)
    add(x + 1, y, x + 1, y + 1)
    add(x + 1, y + 1, x, y + 1)
    add(x, y + 1, x, y)
  }
  const from = new Map<string, [number, number, number, number]>()
  for (const e of edges.values()) from.set(`${e[0]},${e[1]}`, e)

  const first = edges.values().next().value as [number, number, number, number]
  const loop: [number, number][] = []
  let cur = first
  for (let guard = 0; guard <= edges.size; guard++) {
    loop.push([cur[0], cur[1]])
    const next = from.get(`${cur[2]},${cur[3]}`)
    if (!next || next === first) break
    cur = next
  }

  // drop the corners that sit in the middle of a straight run
  const corners = loop.filter((pt, i) => {
    const a = loop[(i - 1 + loop.length) % loop.length]
    const b = loop[(i + 1) % loop.length]
    return (pt[0] - a[0]) * (b[1] - pt[1]) !== (pt[1] - a[1]) * (b[0] - pt[0])
  })

  let cx = 0
  let cy = 0
  for (const [x, y] of cells) {
    cx += x + 0.5
    cy += y + 0.5
  }
  cx /= cells.length
  cy /= cells.length

  const points = corners.map(([x, y]) => ({ x: x - cx, y: y - cy }))
  const r = Math.max(...points.map((p) => Math.hypot(p.x, p.y)))
  const num = (v: number) => String(Math.round(v * 1000) / 1000)
  const d = points.map((p, i) => `${i ? "L" : "M"}${num(p.x)} ${num(p.y)}`).join("") + "Z"
  return { d, points, r }
}

/** True when the outline encloses exactly the shape's area: one whole loop, nothing lost. */
export const loopIsWhole = (cells: readonly Cell[]) => {
  const o = outline(cells)
  // shoelace area of the loop must equal the number of squares
  let a = 0
  for (let i = 0; i < o.points.length; i++) {
    const p = o.points[i]
    const q = o.points[(i + 1) % o.points.length]
    a += p.x * q.y - q.x * p.y
  }
  return Math.abs(Math.abs(a / 2) - cells.length) < 1e-6
}

const QUARTERS = [90, 180, 270]

/**
 * Which rounds of a run are mirrored: half of them, shuffled, and never
 * more than three of a kind in a row. Fourteen coin flips come up 11 to 3
 * often enough that "always say same" would sometimes pay.
 */
export function dealSides(n: number = TOTAL_ROUNDS, rnd: Rnd = Math.random): boolean[] {
  const sides = Array.from({ length: n }, (_, i) => i < Math.floor(n / 2))
  const longestRun = () => {
    let best = 1
    let run = 1
    for (let i = 1; i < n; i++) {
      run = sides[i] === sides[i - 1] ? run + 1 : 1
      if (run > best) best = run
    }
    return best
  }
  for (let tries = 0; tries < 200; tries++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1))
      ;[sides[i], sides[j]] = [sides[j], sides[i]]
    }
    if (longestRun() <= 3) break
  }
  return sides
}

/** Deal one round at a level. Pass `mirrored` to fix the answer; otherwise it is a coin flip. */
export function makeRound(level: number, rnd: Rnd = Math.random, side?: boolean): Round {
  const lv = Math.max(1, Math.min(MAX_LEVEL, level))
  const spec = LEVELS[lv - 1]
  const cells = makeShape(spec.cells, rnd)
  const mirrored = side ?? rnd() < 0.5
  // free angles stay clear of 0 so the pair is never simply a copy
  const turn = spec.free ? 25 + Math.floor(rnd() * 311) : QUARTERS[Math.floor(rnd() * 3)]
  const base = spec.tilt ? Math.floor(rnd() * 360) : 0
  return { level: lv, cells, base, turn, mirrored }
}

export const nextLevel = (level: number, hit: boolean) =>
  Math.max(1, Math.min(MAX_LEVEL, level + (hit ? 1 : -1)))

/** Points for a hit: more at higher levels, a little more for speed. */
export const hitScore = (level: number, timeFraction: number) =>
  POINTS_PER_LEVEL * level + Math.round(SPEED_BONUS * Math.max(0, Math.min(1, timeFraction)))

/**
 * The quickest way to turn the right shape back onto the left: the angle to
 * animate to, starting from base + turn. Never more than half a turn.
 */
export const homeAngle = (base: number, turn: number) => base + (turn > 180 ? 360 : 0)
