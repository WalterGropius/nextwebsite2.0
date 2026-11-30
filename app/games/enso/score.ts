// Scoring for /games/enso: how round is the stroke, and does it close?
//
// A circle is fitted to the dabs by least squares. They sit evenly along
// the line, so a slow passage weighs no more than a fast one.
//
//   roundness  RMS distance from the fitted circle, as a share of its
//              radius. 1% off is about 94, 3% about 81, 5% about 67, 10%
//              about 26 and by 14% there is nothing left.
//   closure    the opening left between the two ends, as an angle seen
//              from the centre: either the part of the turn never drawn or
//              the distance the ends miss each other by, whichever is
//              worse. Touching or crossing is a full close. 10° open is
//              about 76, 30° about 39, 90° nothing. Running on past the
//              start is free for 25°, then costs a little, then a lot.
//
// The score is a weighted geometric mean, roundness 0.6 and closure 0.4:
// near enough "60% round, 40% closed" when the two agree, but half a
// perfect circle is still nothing. Small circles are scaled down: under
// 0.22 of the sheet in radius they lose points, at 0.11 none are left.

import { STEP, type Dab } from "./brush"

export interface Verdict {
  ok: boolean // false: that's not a circle
  score: number // 0..100, one decimal
  roundness: number // 0..100
  closure: number // 0..100
  cx: number // best-fit circle, sheet units
  cy: number
  r: number
  rms: number // RMS radial deviation / radius
  sweep: number // degrees travelled around the centre
  gap: number // closest the two ends come / radius
  open: number // degrees the circle is left open
  extra: number // degrees drawn twice: past the start, or back over itself
  size: number // 0..1, what the size lets through
}

const R_FULL = 0.22
const R_NONE = 0.11
const NONE: Verdict = {
  ok: false,
  score: 0,
  roundness: 0,
  closure: 0,
  cx: 0.5,
  cy: 0.5,
  r: 0,
  rms: 1,
  sweep: 0,
  gap: 9,
  open: 360,
  extra: 0,
  size: 0,
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)
const round1 = (n: number) => Math.round(n * 10) / 10

// Algebraic fit for a start, then Gauss-Newton on the true radial error.
function fitCircle(pts: Dab[]): { cx: number; cy: number; r: number } | null {
  const n = pts.length
  let mx = 0
  let my = 0
  for (const p of pts) {
    mx += p.x
    my += p.y
  }
  mx /= n
  my /= n
  let suu = 0
  let svv = 0
  let suv = 0
  let suuu = 0
  let svvv = 0
  let suvv = 0
  let svuu = 0
  for (const p of pts) {
    const u = p.x - mx
    const v = p.y - my
    suu += u * u
    svv += v * v
    suv += u * v
    suuu += u * u * u
    svvv += v * v * v
    suvv += u * v * v
    svuu += v * u * u
  }
  const det = suu * svv - suv * suv
  if (Math.abs(det) < 1e-12) return null
  const uc = (svv * (suuu + suvv) - suv * (svvv + svuu)) / (2 * det)
  const vc = (suu * (svvv + svuu) - suv * (suuu + suvv)) / (2 * det)
  let cx = mx + uc
  let cy = my + vc
  let r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n)
  if (!Number.isFinite(r)) return null

  const cost = (x: number, y: number, rad: number) => {
    let s = 0
    for (const p of pts) {
      const e = Math.hypot(p.x - x, p.y - y) - rad
      s += e * e
    }
    return s
  }
  let best = cost(cx, cy, r)
  for (let it = 0; it < 12; it++) {
    // Normal equations for the residuals e = |p - c| - r.
    let a11 = 0
    let a12 = 0
    let a13 = 0
    let a22 = 0
    let a23 = 0
    let b1 = 0
    let b2 = 0
    let b3 = 0
    for (const p of pts) {
      const dx = p.x - cx
      const dy = p.y - cy
      const d = Math.hypot(dx, dy) || 1e-9
      const jx = -dx / d
      const jy = -dy / d
      const e = d - r
      a11 += jx * jx
      a12 += jx * jy
      a13 -= jx
      a22 += jy * jy
      a23 -= jy
      b1 -= jx * e
      b2 -= jy * e
      b3 += e
    }
    const a33 = n
    const dd =
      a11 * (a22 * a33 - a23 * a23) - a12 * (a12 * a33 - a23 * a13) + a13 * (a12 * a23 - a22 * a13)
    if (Math.abs(dd) < 1e-14) break
    const sx =
      (b1 * (a22 * a33 - a23 * a23) - a12 * (b2 * a33 - a23 * b3) + a13 * (b2 * a23 - a22 * b3)) / dd
    const sy =
      (a11 * (b2 * a33 - a23 * b3) - b1 * (a12 * a33 - a23 * a13) + a13 * (a12 * b3 - b2 * a13)) / dd
    const sr =
      (a11 * (a22 * b3 - b2 * a23) - a12 * (a12 * b3 - b2 * a13) + b1 * (a12 * a23 - a22 * a13)) / dd
    const next = cost(cx + sx, cy + sy, r + sr)
    if (!(next < best)) break
    cx += sx
    cy += sy
    r += sr
    if (best - next < 1e-14) break
    best = next
  }
  return { cx, cy, r }
}

export function judge(dabs: Dab[]): Verdict {
  const n = dabs.length
  if (n < 16) return NONE
  const fit = fitCircle(dabs)
  if (!fit || !(fit.r > 0.02) || fit.r > 1.5) return NONE
  const { cx, cy, r } = fit

  let sq = 0
  let turned = 0
  let travelled = 0
  let prev = Math.atan2(dabs[0].y - cy, dabs[0].x - cx)
  for (let i = 0; i < n; i++) {
    const p = dabs[i]
    const e = Math.hypot(p.x - cx, p.y - cy) - r
    sq += e * e
    if (i > 0) {
      const a = Math.atan2(p.y - cy, p.x - cx)
      let da = a - prev
      if (da > Math.PI) da -= 2 * Math.PI
      else if (da < -Math.PI) da += 2 * Math.PI
      turned += da
      travelled += Math.abs(da)
      prev = a
    }
  }
  const deg = 180 / Math.PI
  const rms = Math.sqrt(sq / n) / r
  const sweep = Math.abs(turned) * deg

  // How close the opening quarter of the line comes to the closing quarter.
  // Every other dab is plenty; the slack covers the spacing that leaves.
  const q = Math.max(2, Math.floor(n / 4))
  let near = Infinity
  for (let i = 0; i < q; i += 2) {
    const a = dabs[i]
    for (let j = n - q; j < n; j += 2) {
      const d = Math.hypot(a.x - dabs[j].x, a.y - dabs[j].y)
      if (d < near) near = d
    }
  }
  const gap = Math.max(0, near - STEP * 2) / r

  const roundness = 100 * clamp01(1 - 6 * rms - 14 * rms * rms)

  const open = Math.max(2 * Math.asin(Math.min(1, gap / 2)) * deg, 360 - sweep, 0)
  const extra = Math.max(0, sweep - 360) + (travelled * deg - sweep) / 2
  const spare = Math.max(0, extra - 25)
  const closure = Math.max(0, 100 * Math.pow(clamp01(1 - open / 90), 2.33) - 0.2 * spare - 0.0012 * spare * spare)

  const size = clamp01((r - R_NONE) / (R_FULL - R_NONE))
  const ok = roundness > 0 && closure > 0
  const score = ok ? 100 * Math.pow(roundness / 100, 0.6) * Math.pow(closure / 100, 0.4) * size : 0

  return {
    ok,
    score: round1(score),
    roundness: round1(roundness),
    closure: round1(closure),
    cx,
    cy,
    r,
    rms,
    sweep,
    gap,
    open,
    extra,
    size,
  }
}
