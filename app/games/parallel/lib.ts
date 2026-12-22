// Pure helpers for /games/parallel — no React, no DOM, so the page only
// draws what this deals and a node script can check the geometry.
//
// Everything is in drawing units with the origin at the centre of a round
// sheet of radius R. Angles are radians in screen coordinates (y down):
// the base direction is u = (cos θ, sin θ), across it is n = (−sin θ, cos θ).
//
// Two segments run roughly along u. Their directions differ by `delta`
// degrees, shared out between them at random so neither is "the straight
// one". Followed far enough they cross; the round is which end of u that
// crossing lies towards.

export const TOTAL_ROUNDS = 14
export const ANGLE_START = 6 // degrees between the two lines in round one
export const ANGLE_FLOOR = 0.3
export const SHRINK = 0.75 // after a hit
export const RELAX = 1.3 // after a miss
export const R = 100

// A line within a few degrees of horizontal or vertical is drawn as a
// pixel staircase whose rhythm gives its slope away, so both lines keep
// at least this far (degrees) from either axis.
const AXIS_GAP = 7
// Endpoints stay this far inside the rim.
const REACH = 92
// At each end one line overshoots the other by at least this much, and the
// two overshoots differ by at least this much.
const STAGGER = 7

export interface Pt {
  x: number
  y: number
}

export interface Seg {
  c: Pt // midpoint
  h: number // half-length
  a: number // direction, radians
}

export interface Round {
  theta: number
  delta: number // degrees
  lines: [Seg, Seg]
  side: 1 | -1 // +1: they meet towards +u, −1: towards −u
  meet: Pt // where the two infinite lines cross
  along: number // how far out along u that is (always positive)
}

const rad = (deg: number) => (deg * Math.PI) / 180
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

export const dirOf = (a: number): Pt => ({ x: Math.cos(a), y: Math.sin(a) })
export const ends = (s: Seg): [Pt, Pt] => {
  const d = dirOf(s.a)
  return [
    { x: s.c.x - d.x * s.h, y: s.c.y - d.y * s.h },
    { x: s.c.x + d.x * s.h, y: s.c.y + d.y * s.h },
  ]
}

// Where the infinite lines through two segments cross.
function cross(p: Seg, q: Seg): Pt {
  const d1 = dirOf(p.a)
  const d2 = dirOf(q.a)
  const den = d1.x * d2.y - d1.y * d2.x
  const t = ((q.c.x - p.c.x) * d2.y - (q.c.y - p.c.y) * d2.x) / den
  return { x: p.c.x + d1.x * t, y: p.c.y + d1.y * t }
}

export function makeRound(delta: number): Round {
  // Base direction: anywhere in the half turn, minus a band around each axis.
  const margin = AXIS_GAP + delta
  const theta = rad(rnd(margin, 90 - margin) + (Math.random() < 0.5 ? 0 : 90))
  const u = dirOf(theta)
  const n = { x: -u.y, y: u.x }

  const gap = rnd(24, 58) // between the two lines, across
  const mid = rnd(-9, 9) // the pair as a whole, across
  const share = Math.random() // how the difference is split between them
  const turn = Math.random() < 0.5 ? 1 : -1
  const across = [mid + gap / 2, mid - gap / 2]

  // Different lengths, slid along each other. If the tips sat opposite each
  // other, the two gaps between them could simply be compared, so at both
  // ends one line must overshoot the other, and by clearly different amounts.
  let slide = [0, 0]
  let half = [60, 60]
  for (let i = 0; i < 200; i++) {
    slide = [rnd(-18, 18), rnd(-18, 18)]
    half = across.map((d, j) => {
      const room = Math.sqrt(REACH * REACH - d * d) - Math.abs(slide[j]) - 2
      return rnd(44, Math.max(46, Math.min(80, room)))
    })
    const front = Math.abs(slide[0] + half[0] - slide[1] - half[1])
    const back = Math.abs(slide[0] - half[0] - slide[1] + half[1])
    if (front >= STAGGER && back >= STAGGER && Math.abs(front - back) >= STAGGER) break
  }

  const build = (j: number, tilt: number): Seg => {
    const seg: Seg = {
      c: { x: u.x * slide[j] + n.x * across[j], y: u.y * slide[j] + n.y * across[j] },
      h: half[j],
      a: theta + rad(tilt),
    }
    // The tilt can push a far end over the rim: pull it back in.
    for (let i = 0; i < 20; i++) {
      const far = Math.max(...ends(seg).map((p) => Math.hypot(p.x, p.y)))
      if (far <= REACH) break
      seg.h -= 2
    }
    return seg
  }

  const a = build(0, turn * delta * share)
  const b = build(1, -turn * delta * (1 - share))
  const meet = cross(a, b)
  const t = meet.x * u.x + meet.y * u.y

  return { theta, delta, lines: [a, b], side: t >= 0 ? 1 : -1, meet, along: Math.abs(t) }
}

export const levelOf = (delta: number) =>
  Math.max(1, Math.round(Math.log(ANGLE_START / delta) / Math.log(1 / SHRINK)) + 1)

export const nextDelta = (delta: number, hit: boolean) =>
  hit ? Math.max(ANGLE_FLOOR, delta * SHRINK) : Math.min(ANGLE_START, delta * RELAX)
