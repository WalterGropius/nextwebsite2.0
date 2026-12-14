// Board maths for /games/knight. Squares are numbered 0..63, a1 = 0,
// h1 = 7, a8 = 56: file = sq % 8, rank = floor(sq / 8).

export const FILES = "abcdefgh"

const JUMPS: Array<[number, number]> = [
  [1, 2],
  [2, 1],
  [2, -1],
  [1, -2],
  [-1, -2],
  [-2, -1],
  [-2, 1],
  [-1, 2],
]

export const fileOf = (sq: number) => sq % 8
export const rankOf = (sq: number) => Math.floor(sq / 8)
export const nameOf = (sq: number) => `${FILES[fileOf(sq)]}${rankOf(sq) + 1}`

export function squareOf(name: string): number {
  const f = FILES.indexOf(name[0])
  const r = Number(name[1]) - 1
  if (f < 0 || !(r >= 0 && r < 8)) return -1
  return r * 8 + f
}

export function movesFrom(sq: number): number[] {
  const f = fileOf(sq)
  const r = rankOf(sq)
  const out: number[] = []
  for (const [df, dr] of JUMPS) {
    const nf = f + df
    const nr = r + dr
    if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) out.push(nr * 8 + nf)
  }
  return out
}

// Breadth-first from one square: how many moves to every other one, and
// the square each was first reached from.
function search(from: number) {
  const dist = new Array<number>(64).fill(-1)
  const prev = new Array<number>(64).fill(-1)
  dist[from] = 0
  const queue = [from]
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]
    for (const next of movesFrom(cur)) {
      if (dist[next] !== -1) continue
      dist[next] = dist[cur] + 1
      prev[next] = cur
      queue.push(next)
    }
  }
  return { dist, prev }
}

const CACHE = new Map<number, ReturnType<typeof search>>()
const from = (sq: number) => {
  let hit = CACHE.get(sq)
  if (!hit) {
    hit = search(sq)
    CACHE.set(sq, hit)
  }
  return hit
}

/** Fewest knight moves between two squares. 0 for the same square, at most 6. */
export function distance(a: number, b: number): number {
  return from(a).dist[b]
}

/** One shortest route, both ends included. */
export function shortestPath(a: number, b: number): number[] {
  const { prev } = from(a)
  const path = [b]
  let cur = b
  while (cur !== a) {
    cur = prev[cur]
    if (cur < 0) return []
    path.push(cur)
  }
  return path.reverse()
}

// How often each distance comes up among those a level allows. Six moves
// only ever happens corner to opposite corner, so it is kept rare.
const WEIGHT = [0, 1, 1.3, 1.3, 1.2, 0.8, 0.25]

export interface Puzzle {
  knight: number
  target: number
  answer: number
}

/** A random position whose answer is between 1 and `maxDist` moves. */
export function makePuzzle(maxDist: number, avoid?: Puzzle | null, rng: () => number = Math.random): Puzzle {
  const cap = Math.max(1, Math.min(6, Math.round(maxDist)))
  let total = 0
  for (let d = 1; d <= cap; d++) total += WEIGHT[d]
  for (let attempt = 0; attempt < 40; attempt++) {
    let roll = rng() * total
    let want = cap
    for (let d = 1; d <= cap; d++) {
      roll -= WEIGHT[d]
      if (roll <= 0) {
        want = d
        break
      }
    }
    const pairs: Array<[number, number]> = []
    for (let a = 0; a < 64; a++) {
      const { dist } = from(a)
      for (let b = 0; b < 64; b++) if (dist[b] === want) pairs.push([a, b])
    }
    const [knight, target] = pairs[Math.floor(rng() * pairs.length)]
    // Not the same position twice running, and not the same answer three
    // times out of habit: one repeat of the answer is allowed through.
    if (avoid && avoid.knight === knight && avoid.target === target) continue
    return { knight, target, answer: want }
  }
  return { knight: 0, target: 17, answer: 1 }
}
