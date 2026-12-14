// Pure helpers for /games/life — no React, no DOM, so the page only draws
// what this deals and a node script can check the rule.
//
// A grid is n × n cells, row-major, 1 = alive. Cells beyond the edge are
// dead, always. One step of Conway's rule:
//
//   dead cell, exactly 3 live neighbours   → born
//   live cell, 2 or 3 live neighbours      → stays
//   anything else                          → empty

export type Cells = number[]

export interface Level {
  n: number
  kind: "preset" | "soup"
  live: [number, number] // how many cells start alive
  points: number // what a perfect grid is worth
  seconds: number // 0 = no clock
}

export interface Puzzle {
  level: number // 1-based
  n: number
  now: Cells
  next: Cells
  still: boolean // a still life: next equals now
}

export interface Grade {
  hit: number // alive, and marked
  missed: number // alive, not marked
  extra: number // marked, but dead
  wrong: number // missed + extra
  perfect: boolean
  fraction: number // 0…1 share of the round's points
}

// ------------------------------------------------------------ constants

export const TOTAL_ROUNDS = 8

// Three rounds on 5 × 5, then the sheet grows. The clock only starts once
// the grid is big enough that counting could go on for ever.
export const LEVELS: Level[] = [
  { n: 5, kind: "preset", live: [3, 5], points: 60, seconds: 0 },
  { n: 5, kind: "soup", live: [5, 6], points: 90, seconds: 0 },
  { n: 5, kind: "soup", live: [7, 9], points: 120, seconds: 0 },
  { n: 6, kind: "soup", live: [8, 10], points: 150, seconds: 100 },
  { n: 6, kind: "soup", live: [11, 14], points: 180, seconds: 110 },
  { n: 7, kind: "soup", live: [12, 15], points: 210, seconds: 140 },
  { n: 7, kind: "soup", live: [16, 21], points: 250, seconds: 160 },
]
export const MAX_LEVEL = LEVELS.length

// A nearly right grid earns at most this share; only a clean one earns all.
const NEARLY = 0.6

// ----------------------------------------------------------------- rule

export function neighbours(cells: Cells, n: number, r: number, c: number): number {
  let k = 0
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const rr = r + dr
      const cc = c + dc
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue
      k += cells[rr * n + cc]
    }
  }
  return k
}

export function step(cells: Cells, n: number): Cells {
  const out: Cells = new Array(n * n).fill(0)
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const k = neighbours(cells, n, r, c)
      const alive = cells[r * n + c] === 1
      out[r * n + c] = alive ? (k === 2 || k === 3 ? 1 : 0) : k === 3 ? 1 : 0
    }
  }
  return out
}

const count = (cells: Cells) => cells.reduce((a, b) => a + b, 0)
const differ = (a: Cells, b: Cells) => a.reduce((d, v, i) => d + (v !== b[i] ? 1 : 0), 0)

// -------------------------------------------------------------- dealing

type Shape = Array<[number, number]> // [row, col]

// Small patterns worth knowing by sight.
const MOVING: Shape[] = [
  [[0, 0], [0, 1], [0, 2]], // blinker
  [[0, 0], [0, 1], [1, 0]], // corner: closes into a block
  [[0, 0], [0, 1], [0, 2], [1, 1]], // T
  [[0, 1], [0, 2], [1, 0], [1, 1]], // S
  [[0, 0], [1, 0], [2, 0], [2, 1]], // L
  [[0, 0], [0, 1], [0, 2], [0, 3]], // bar of four
  [[0, 1], [1, 2], [2, 0], [2, 1], [2, 2]], // glider
]
const STILL: Shape[] = [
  [[0, 0], [0, 1], [1, 0], [1, 1]], // block
  [[0, 1], [1, 0], [1, 2], [2, 1]], // tub
  [[0, 0], [0, 1], [1, 0], [1, 2], [2, 1]], // boat
]

const int = (rnd: () => number, n: number) => Math.min(n - 1, Math.floor(rnd() * n))

// One of the eight ways to turn or flip a shape, pushed back to the corner.
function turned(shape: Shape, k: number): Shape {
  let out = shape.map(([r, c]) => [r, c] as [number, number])
  if (k >= 4) out = out.map(([r, c]) => [r, -c])
  for (let i = 0; i < k % 4; i++) out = out.map(([r, c]) => [c, -r])
  const r0 = Math.min(...out.map((p) => p[0]))
  const c0 = Math.min(...out.map((p) => p[1]))
  return out.map(([r, c]) => [r - r0, c - c0])
}

function placed(shape: Shape, n: number, rnd: () => number): Cells | null {
  const s = turned(shape, int(rnd, 8))
  const h = Math.max(...s.map((p) => p[0])) + 1
  const w = Math.max(...s.map((p) => p[1])) + 1
  if (h > n || w > n) return null
  const r0 = int(rnd, n - h + 1)
  const c0 = int(rnd, n - w + 1)
  const cells: Cells = new Array(n * n).fill(0)
  for (const [r, c] of s) cells[(r + r0) * n + c + c0] = 1
  return cells
}

// A soup that clumps: most new cells land next to one that is already
// alive, so the neighbours actually interact instead of dying alone.
function soup(n: number, live: number, rnd: () => number): Cells {
  const cells: Cells = new Array(n * n).fill(0)
  const alive: number[] = []
  const add = (i: number) => {
    if (cells[i]) return
    cells[i] = 1
    alive.push(i)
  }
  add(int(rnd, n * n))
  for (let guard = 0; alive.length < live && guard < 4000; guard++) {
    if (rnd() < 0.82) {
      const from = alive[int(rnd, alive.length)]
      const r = Math.floor(from / n) + int(rnd, 3) - 1
      const c = (from % n) + int(rnd, 3) - 1
      if (r >= 0 && c >= 0 && r < n && c < n) add(r * n + c)
    } else add(int(rnd, n * n))
  }
  return cells
}

// Never a dull one: the next generation keeps at least three cells, and
// (unless a still life was asked for) it is not the grid you are looking at.
function worthIt(now: Cells, next: Cells, minChange: number): boolean {
  return count(next) >= 3 && differ(now, next) >= minChange
}

export function makePuzzle(level: number, rnd: () => number = Math.random, allowStill = false): Puzzle {
  const lv = Math.max(1, Math.min(MAX_LEVEL, Math.round(level)))
  const L = LEVELS[lv - 1]
  const n = L.n

  if (L.kind === "preset") {
    if (allowStill) {
      for (let tries = 0; tries < 40; tries++) {
        const now = placed(STILL[int(rnd, STILL.length)], n, rnd)
        if (!now) continue
        const next = step(now, n)
        if (differ(now, next) === 0) return { level: lv, n, now, next, still: true }
      }
    }
    for (let tries = 0; tries < 400; tries++) {
      const now = placed(MOVING[int(rnd, MOVING.length)], n, rnd)
      if (!now) continue
      const next = step(now, n)
      if (worthIt(now, next, 2)) return { level: lv, n, now, next, still: false }
    }
  } else {
    const [lo, hi] = L.live
    for (let tries = 0; tries < 2000; tries++) {
      const live = lo + int(rnd, hi - lo + 1)
      const now = soup(n, live, rnd)
      const next = step(now, n)
      const enough = Math.max(3, Math.ceil(live * 0.4))
      if (count(next) >= enough && worthIt(now, next, Math.max(3, Math.ceil(live * 0.35)))) {
        return { level: lv, n, now, next, still: false }
      }
    }
  }

  // Unreachable in practice; a centred blinker always qualifies.
  const now: Cells = new Array(n * n).fill(0)
  const mid = Math.floor(n / 2)
  for (const dc of [-1, 0, 1]) now[mid * n + mid + dc] = 1
  return { level: lv, n, now, next: step(now, n), still: false }
}

// -------------------------------------------------------------- scoring

// Most of the grid is dead, so plain cell accuracy would pay for marking
// nothing. This scores the live cells instead (F1), squares it, and keeps
// the top 40 % of the points for a grid with no mistake at all.
export function grade(truth: Cells, marked: Cells): Grade {
  let hit = 0
  let missed = 0
  let extra = 0
  for (let i = 0; i < truth.length; i++) {
    const t = truth[i] === 1
    const m = marked[i] === 1
    if (t && m) hit++
    else if (t) missed++
    else if (m) extra++
  }
  const wrong = missed + extra
  const perfect = wrong === 0
  const f1 = hit === 0 ? 0 : (2 * hit) / (2 * hit + wrong)
  return { hit, missed, extra, wrong, perfect, fraction: perfect ? 1 : NEARLY * f1 * f1 }
}

export const roundScore = (level: number, g: Grade) =>
  Math.round(LEVELS[Math.max(1, Math.min(MAX_LEVEL, level)) - 1].points * g.fraction)

// Clean grid: one level up. One or two cells off: stay. Worse: one down.
export const nextLevel = (level: number, wrong: number) =>
  wrong === 0 ? Math.min(MAX_LEVEL, level + 1) : wrong <= 2 ? level : Math.max(1, level - 1)
