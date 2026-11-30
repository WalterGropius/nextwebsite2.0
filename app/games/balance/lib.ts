// Pure helpers for /games/balance — no React, no DOM, so the page only
// draws what this deals and a node script can check the sums.
//
// The sheet is 100 × 100 units: every distance here is already a
// percentage of the sheet's width. A shape weighs its area times its tone
// (1 = full ink, a grey proportionally less). For the loose shape there is
// exactly one spot that puts the centre of mass of the whole sheet on the
// sheet's centre:
//
//   spot = centre − Σ wᵢ (pᵢ − centre) / w_loose        (i over the fixed shapes)
//
// and anywhere else the centre of mass is off by the distance to that
// spot times the loose shape's share of the total weight.

// ---------------------------------------------------------------- types

export type Kind = "circle" | "square" | "triangle"

export interface Pt {
  x: number
  y: number
}

// x, y is the centroid, which is what weighs.
export interface Shape extends Pt {
  kind: Kind
  area: number
  tone: number
  rot: number // degrees; a circle ignores it
}

export interface Puzzle {
  fixed: Shape[]
  loose: Shape // x, y is where it starts
  answer: Pt
}

export interface Level {
  fixed: number // how many shapes stay put
  area: [number, number] // their sizes
  loose: [number, number] // the loose one's size
  greys: [number, number] // how many of all the shapes are grey
  tilt: boolean
}

// ------------------------------------------------------------ constants

export const SHEET = 100
export const CENTRE: Pt = { x: SHEET / 2, y: SHEET / 2 }
export const TONES = [1, 0.6, 0.3] as const

// Two fixed shapes grow to five, the sizes spread out, and from the
// fifth round some shapes are grey.
export const LEVELS: Level[] = [
  { fixed: 2, area: [260, 440], loose: [240, 420], greys: [0, 0], tilt: false },
  { fixed: 2, area: [190, 560], loose: [200, 520], greys: [0, 0], tilt: false },
  { fixed: 3, area: [150, 600], loose: [260, 640], greys: [0, 0], tilt: true },
  { fixed: 3, area: [110, 700], loose: [280, 760], greys: [0, 0], tilt: true },
  { fixed: 3, area: [130, 640], loose: [300, 700], greys: [1, 2], tilt: true },
  { fixed: 4, area: [100, 640], loose: [340, 800], greys: [2, 2], tilt: true },
  { fixed: 4, area: [80, 700], loose: [360, 860], greys: [2, 3], tilt: true },
  { fixed: 5, area: [70, 620], loose: [400, 900], greys: [3, 3], tilt: true },
]
export const TOTAL_ROUNDS = LEVELS.length
export const TONE_ROUND = LEVELS.findIndex((l) => l.greys[1] > 0)

// A triangle reaches much further than a circle of the same area.
const MAX_AREA: Record<Kind, number> = { circle: 900, square: 900, triangle: 640 }

export const DRAG_EDGE = 4 // how close to the edge the loose shape can be dragged
export const EDGE = 5 // fixed shapes, and the loose one's start, keep this far in
export const ANSWER_EDGE = 7 // the answer further still: the wall never gives it away
export const CLEAR = 3 // the gap kept between shapes
export const MIN_SHARE = 0.2 // the loose shape's share of all the weight…
export const MAX_SHARE = 0.45
export const CENTRED_MISS = 5 // dropping it on the centre has to miss by this much
export const START_FAR = 30 // it starts this far from its spot…
export const START_MISS = 10 // …and far enough that leaving it there scores next to nothing

export const FULL_AT = 0.5 // a miss this small is full marks
export const ZERO_AT = 12 // a miss this big is nothing

// ------------------------------------------------------------- geometry

const TAU = Math.PI * 2

export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

// The furthest a shape reaches from its centroid: the radius of a circle,
// half the diagonal of a square, centroid to tip of an equilateral triangle.
export function reach(s: Pick<Shape, "kind" | "area">): number {
  if (s.kind === "circle") return Math.sqrt(s.area / Math.PI)
  if (s.kind === "square") return Math.sqrt(s.area / 2)
  return Math.sqrt((4 * s.area) / (3 * Math.sqrt(3)))
}

// Corners around the centroid; a circle has none. `grow` pushes every
// edge outwards by that much, for drawing an outline round the shape.
export function corners(s: Pick<Shape, "kind" | "area" | "rot">, grow = 0): Pt[] {
  if (s.kind === "circle") return []
  const n = s.kind === "square" ? 4 : 3
  const r = reach(s) + grow / Math.cos(Math.PI / n)
  const a0 = (s.rot * Math.PI) / 180 + (s.kind === "square" ? Math.PI / 4 : -Math.PI / 2)
  return Array.from({ length: n }, (_, i) => {
    const a = a0 + (i / n) * TAU
    return { x: r * Math.cos(a), y: r * Math.sin(a) }
  })
}

// How far the shape reaches left, right, up and down from its centroid.
export function extent(s: Pick<Shape, "kind" | "area" | "rot">) {
  if (s.kind === "circle") {
    const r = reach(s)
    return { l: r, r, t: r, b: r }
  }
  const c = corners(s)
  return {
    l: -Math.min(...c.map((p) => p.x)),
    r: Math.max(...c.map((p) => p.x)),
    t: -Math.min(...c.map((p) => p.y)),
    b: Math.max(...c.map((p) => p.y)),
  }
}

export interface Box {
  x0: number
  x1: number
  y0: number
  y1: number
}

// Where the centroid may sit so the whole shape stays `margin` inside the sheet.
export function room(s: Pick<Shape, "kind" | "area" | "rot">, margin: number): Box {
  const e = extent(s)
  return { x0: margin + e.l, x1: SHEET - margin - e.r, y0: margin + e.t, y1: SHEET - margin - e.b }
}

export const inside = (p: Pt, b: Box) => p.x >= b.x0 && p.x <= b.x1 && p.y >= b.y0 && p.y <= b.y1

export const clampTo = (p: Pt, b: Box): Pt => ({
  x: Math.min(b.x1, Math.max(b.x0, p.x)),
  y: Math.min(b.y1, Math.max(b.y0, p.y)),
})

// Distance from p to the segment u–v.
function toSegment(p: Pt, u: Pt, v: Pt): number {
  const dx = v.x - u.x
  const dy = v.y - u.y
  const t = Math.min(1, Math.max(0, ((p.x - u.x) * dx + (p.y - u.y) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(p.x - u.x - t * dx, p.y - u.y - t * dy)
}

// Distance from p to a convex outline, negative inside it. corners() runs
// one way round, so inside is the same side of every edge.
function toOutline(p: Pt, poly: Pt[]): number {
  let d = Infinity
  let within = true
  for (let i = 0; i < poly.length; i++) {
    const u = poly[i]
    const v = poly[(i + 1) % poly.length]
    d = Math.min(d, toSegment(p, u, v))
    if ((v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x) < 0) within = false
  }
  return within ? -d : d
}

// Two convex outlines are apart exactly when some edge of one has the
// whole of the other on its far side.
function apart(a: Pt[], b: Pt[]): boolean {
  for (const [p, q] of [
    [a, b],
    [b, a],
  ]) {
    for (let i = 0; i < p.length; i++) {
      const u = p[i]
      const v = p[(i + 1) % p.length]
      if (q.every((w) => (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x) < 0)) return true
    }
  }
  return false
}

// The gap between two shapes, exact; negative when they overlap. `aAt`
// and `bAt` try a shape somewhere other than where it sits.
export function gap(a: Shape, b: Shape, aAt: Pt = a, bAt: Pt = b): number {
  const pa = corners(a).map((c) => ({ x: aAt.x + c.x, y: aAt.y + c.y }))
  const pb = corners(b).map((c) => ({ x: bAt.x + c.x, y: bAt.y + c.y }))
  if (!pa.length && !pb.length) return dist(aAt, bAt) - reach(a) - reach(b)
  if (!pa.length) return toOutline(aAt, pb) - reach(a)
  if (!pb.length) return toOutline(bAt, pa) - reach(b)
  if (!apart(pa, pb)) return -1
  // apart, so the closest approach is at a corner of one of them
  let d = Infinity
  for (const p of pa) d = Math.min(d, toOutline(p, pb))
  for (const p of pb) d = Math.min(d, toOutline(p, pa))
  return d
}

// --------------------------------------------------------------- weight

export const weight = (s: Pick<Shape, "area" | "tone">) => s.area * s.tone

export function centreOfMass(shapes: Shape[]): Pt {
  let w = 0
  let x = 0
  let y = 0
  for (const s of shapes) {
    const m = weight(s)
    w += m
    x += m * s.x
    y += m * s.y
  }
  return { x: x / w, y: y / w }
}

// The one spot where the loose shape balances the sheet.
export function balancePoint(fixed: Shape[], loose: Pick<Shape, "area" | "tone">): Pt {
  let x = 0
  let y = 0
  for (const s of fixed) {
    const m = weight(s)
    x += m * (s.x - CENTRE.x)
    y += m * (s.y - CENTRE.y)
  }
  const m = weight(loose)
  return { x: CENTRE.x - x / m, y: CENTRE.y - y / m }
}

// The loose shape's share of all the weight on the sheet.
export function share(p: Puzzle): number {
  const w = weight(p.loose)
  return w / (w + p.fixed.reduce((sum, s) => sum + weight(s), 0))
}

// Put the loose shape at `at` and weigh the sheet: where the centre of
// mass lands, and how far that is from the centre (% of the sheet's width).
export function weigh(p: Puzzle, at: Pt): { com: Pt; miss: number } {
  const com = centreOfMass([...p.fixed, { ...p.loose, x: at.x, y: at.y }])
  return { com, miss: dist(com, CENTRE) }
}

// 0..100 from the miss. About 1% is excellent (94), 5% is middling (52),
// 10% is poor (10).
export function scoreOf(miss: number): number {
  const t = Math.min(1, Math.max(0, (miss - FULL_AT) / (ZERO_AT - FULL_AT)))
  return Math.round(100 * Math.pow(1 - t, 1.3))
}

// -------------------------------------------------------------- dealing

type Rand = () => number

function shuffle<T>(list: T[], rand: Rand): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

// One try at a puzzle; null when the layout doesn't work out.
export function dealOnce(level: Level, rand: Rand = Math.random): Puzzle | null {
  const between = (a: number, b: number) => a + rand() * (b - a)
  const n = level.fixed

  // circle, square, triangle in some order, repeating: three shapes are
  // always one of each
  const kinds = shuffle<Kind>(["circle", "square", "triangle"], rand)
  const greyCount = level.greys[0] + Math.floor(rand() * (level.greys[1] - level.greys[0] + 1))
  const grey = new Set(
    shuffle(
      Array.from({ length: n + 1 }, (_, i) => i),
      rand,
    ).slice(0, greyCount),
  )

  const blank = (i: number, [lo, hi]: [number, number]): Shape => {
    const kind = kinds[i % kinds.length]
    return {
      kind,
      x: 0,
      y: 0,
      // even odds across the range in ratio terms, so small ones do turn up
      area: Math.min(lo * Math.pow(hi / lo, rand()), MAX_AREA[kind]),
      tone: grey.has(i) ? (rand() < 0.5 ? TONES[1] : TONES[2]) : TONES[0],
      rot: level.tilt && kind !== "circle" && rand() < 0.75 ? rand() * 360 : 0,
    }
  }

  // somewhere on the sheet, clear of the shapes already down
  const fixed: Shape[] = []
  const settle = (s: Shape, tries: number, ok: (at: Pt) => boolean = () => true): boolean => {
    const box = room(s, EDGE)
    for (let k = 0; k < tries; k++) {
      const at = { x: between(box.x0, box.x1), y: between(box.y0, box.y1) }
      if (ok(at) && fixed.every((o) => gap(s, o, at) >= CLEAR)) {
        s.x = at.x
        s.y = at.y
        return true
      }
    }
    return false
  }

  for (let i = 0; i < n; i++) {
    const s = blank(i, level.area)
    if (!settle(s, 40)) return null
    fixed.push(s)
  }
  const fixedWeight = fixed.reduce((sum, s) => sum + weight(s), 0)

  // a few goes at a loose shape that suits this layout
  for (let k = 0; k < 6; k++) {
    const loose = blank(n, level.loose)
    const part = weight(loose) / (fixedWeight + weight(loose))
    if (part < MIN_SHARE || part > MAX_SHARE) continue

    const answer = balancePoint(fixed, loose)
    if (!inside(answer, room(loose, ANSWER_EDGE))) continue
    if (part * dist(answer, CENTRE) < CENTRED_MISS) continue
    if (!fixed.every((o) => gap(loose, o, answer) >= CLEAR)) continue

    const far = (at: Pt) => {
      const d = dist(at, answer)
      return d >= START_FAR && part * d >= START_MISS
    }
    if (settle(loose, 60, far)) return { fixed, loose, answer }
  }
  return null
}

// A plain deal that is known to work, in case the dice never do.
export function fallback(): Puzzle {
  const fixed: Shape[] = [
    { kind: "circle", x: 28, y: 40, area: 400, tone: 1, rot: 0 },
    { kind: "square", x: 55, y: 24, area: 300, tone: 1, rot: 0 },
  ]
  const loose: Shape = { kind: "triangle", x: 22, y: 76, area: 420, tone: 1, rot: 0 }
  return { fixed, loose, answer: balancePoint(fixed, loose) }
}

// The puzzle for a round (0-based).
export function makePuzzle(round: number, rand: Rand = Math.random): Puzzle {
  const level = LEVELS[Math.min(LEVELS.length - 1, Math.max(0, round))]
  for (let i = 0; i < 4000; i++) {
    const p = dealOnce(level, rand)
    if (p) return p
  }
  return fallback()
}
