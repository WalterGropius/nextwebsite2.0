// Scoring for /games/line: how straight is the stroke, and do its ends land?
//
// The dabs sit evenly along the stroke (brush.ts), so a slow passage weighs
// no more than a fast one.
//
//   straight   RMS distance of the dabs from the stroke's OWN best-fit line,
//              as a share of the stroke's length. Measured against its own
//              line, so a ruler-straight stroke that lands beside the ring
//              is still straight; where it lands is the next number's job.
//              0.25% off is about 95, 0.5% about 90, 1% about 80, 2% about
//              54, 3% about 23, and by 3.7% there is nothing left: that is
//              a line bowing out by an eighth of its own length.
//   ends       how far the stroke ends from the ring, plus half of how far
//              it started from the dot, as a share of the line asked for.
//              2% is about 95, 5% about 76, 10% about 45, 20% about 17.
//   pace       how even the going was through the middle of the stroke: the
//              time each equal stretch took, its spread over its mean. The
//              swell of a normal stroke is free; a stop is not. Counts for
//              a tenth.
//
// The score is a weighted geometric mean, straight 0.55 and ends 0.45, so a
// perfect line to the wrong place and a wobble that happens to arrive both
// lose; then up to a tenth comes off for an uneven pace.

import { STEP, type Dab } from "../enso/brush"

export interface Target {
  ax: number
  ay: number
  bx: number
  by: number
}

export type Reason = "" | "short" | "backwards" | "tangle" | "bent"

export interface Verdict {
  ok: boolean // false: that's not a line
  reason: Reason
  score: number // 0..100, one decimal
  straight: number // 0..100
  ends: number // 0..100
  pace: number // 0..100
  rms: number // RMS distance from its own line / its length
  miss: number // end to ring / length asked for
  startMiss: number // start to dot / length asked for
  cv: number // spread of the time per stretch / its mean
}

const DOT_FREE = 0.012 // a start anywhere on the dot is on the dot
const RING_FREE = 0.008
const SEGMENTS = 8

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)
const round1 = (n: number) => Math.round(n * 10) / 10

// Time taken over equal lengths of the middle of the stroke: the landing and
// the lift are left out, they are slow in every stroke. Time rather than
// speed, so one hesitation shows as plainly as it looks.
function spread(dabs: Dab[]): number {
  const n = dabs.length
  const a = Math.floor((n - 1) * 0.1)
  const b = Math.ceil((n - 1) * 0.9)
  if (b - a < SEGMENTS * 2) return 0
  const v: number[] = []
  for (let k = 0; k < SEGMENTS; k++) {
    const i0 = a + Math.round((k * (b - a)) / SEGMENTS)
    const i1 = a + Math.round(((k + 1) * (b - a)) / SEGMENTS)
    v.push(Math.max(0, dabs[i1].t - dabs[i0].t) / Math.max(1, i1 - i0))
  }
  const m = v.reduce((s, x) => s + x, 0) / v.length
  if (!(m > 0)) return 0
  return Math.sqrt(v.reduce((s, x) => s + (x - m) * (x - m), 0) / v.length) / m
}

export function judge(dabs: Dab[], goal: Target): Verdict {
  const n = dabs.length
  const asked = Math.hypot(goal.bx - goal.ax, goal.by - goal.ay)
  const none: Verdict = {
    ok: false,
    reason: "short",
    score: 0,
    straight: 0,
    ends: 0,
    pace: 0,
    rms: 1,
    miss: 1,
    startMiss: 1,
    cv: 0,
  }
  if (n < 3 || !(asked > 0)) return none

  const p0 = dabs[0]
  const p1 = dabs[n - 1]
  const chord = Math.hypot(p1.x - p0.x, p1.y - p0.y)
  const path = (n - 1) * STEP

  // The line the stroke fits best: through its centre, along its long axis.
  let mx = 0
  let my = 0
  for (const d of dabs) {
    mx += d.x
    my += d.y
  }
  mx /= n
  my /= n
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (const d of dabs) {
    sxx += (d.x - mx) * (d.x - mx)
    syy += (d.y - my) * (d.y - my)
    sxy += (d.x - mx) * (d.y - my)
  }
  const axis = 0.5 * Math.atan2(2 * sxy, sxx - syy)
  const ux = Math.cos(axis)
  const uy = Math.sin(axis)
  let off = 0
  let lo = Infinity
  let hi = -Infinity
  for (const d of dabs) {
    const along = (d.x - mx) * ux + (d.y - my) * uy
    const across = (d.y - my) * ux - (d.x - mx) * uy
    off += across * across
    if (along < lo) lo = along
    if (along > hi) hi = along
  }
  const span = hi - lo
  const rms = span > 0 ? Math.sqrt(off / n) / span : 1

  const startMiss = Math.max(0, Math.hypot(p0.x - goal.ax, p0.y - goal.ay) - DOT_FREE) / asked
  const miss = Math.max(0, Math.hypot(p1.x - goal.bx, p1.y - goal.by) - RING_FREE) / asked
  const cv = spread(dabs)

  const straight = 100 * clamp01(1 - 18 * rms - 250 * rms * rms)
  const m = miss + 0.5 * startMiss
  const ends = 100 / (1 + (m / 0.09) * (m / 0.09))
  const pace = 100 * clamp01(1 - (cv - 0.35) / 0.75)

  // Which way it went, against which way it was asked to go.
  const forward = (p1.x - p0.x) * (goal.bx - goal.ax) + (p1.y - p0.y) * (goal.by - goal.ay)
  let reason: Reason = ""
  if (path < 0.25 * asked) reason = "short"
  else if (path > chord * 1.35) reason = "tangle"
  else if (forward <= 0) reason = "backwards"
  else if (straight <= 0) reason = "bent"

  const ok = reason === ""
  const score = ok ? 100 * Math.pow(straight / 100, 0.55) * Math.pow(ends / 100, 0.45) * (0.9 + 0.1 * (pace / 100)) : 0
  return {
    ok,
    reason,
    score: round1(score),
    straight: round1(straight),
    ends: round1(ends),
    pace: Math.round(pace),
    rms,
    miss,
    startMiss,
    cv,
  }
}
