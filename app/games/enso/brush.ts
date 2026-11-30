// Brush maths for /games/enso: pointer samples in, an ink stroke out.
//
// Everything is in sheet units (0..1 across the square sheet), so a stroke
// survives a resize and draws the same at thumbnail size.
//
// The hand goes through three small filters before it reaches the paper:
//   1. a lazy brush: the brush is pulled along on a string LAZY long, so
//      jitter smaller than that never arrives. Distance based, not time
//      based, so it does not bend the shape more when you go faster.
//   2. a quadratic curve through the midpoints of the brush's path, which
//      rounds the corners a 60 Hz pointer leaves at speed.
//   3. a walker that drops a dab every STEP along that curve. Each dab
//      carries the width its speed earned: slow is thick, fast is thin.
//
// ribbons() then turns the dabs into outlines to fill: a few bristle bands
// that sit shoulder to shoulder while the brush is slow and full, and pull
// apart into streaks as it runs fast and dry.

export interface Dab {
  x: number
  y: number
  t: number // ms, same clock as performance.now()
  w: number // full width of the brush here
}

export const STEP = 0.004
export const TAP = 0.05 // anything shorter is a touch, not a stroke
export const MAX_DABS = 1500 // six sheet-widths of line: the brush is empty by then

const LAZY = 0.011
const W_MIN = 0.009
const W_MAX = 0.046
const V_HALF = 1.5 // sheet-widths per second at which the line is half-way thin
const TAU_V = 70 // ms of memory in the speed estimate
const TAPER_IN = 0.045 // the brush lands quickly…
const TAPER_OUT = 0.085 // …and lifts slowly
const H_MIN = 0.0016 // the finest hair the tip can leave
const STREAKS = 4
const LAP = 0.05 // how far neighbouring bands overlap, in half-widths

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)
const smooth = (n: number) => {
  const u = clamp01(n)
  return u * u * (3 - 2 * u)
}
const widthFor = (v: number) => W_MIN + (W_MAX - W_MIN) / (1 + Math.pow(v / V_HALF, 1.6))

// Cheap repeatable noise, so a stroke keeps its bristles on every repaint.
function rand(seed: number, a: number, b: number) {
  const s = Math.sin(seed * 12.9898 + a * 78.233 + b * 37.719) * 43758.5453
  return s - Math.floor(s)
}

interface Knot {
  x: number
  y: number
  t: number
}

export class Brush {
  readonly dabs: Dab[] = []
  readonly seed = 1 + Math.random() * 999

  private bx: number // the lazy brush
  private by: number
  private px: number // the hand
  private py: number
  private pt: number
  private c0: Knot // last two knots of the curve
  private c1: Knot | null = null
  private wx: number // the walker
  private wy: number
  private wt: number
  private carry = 0
  private v = 0
  private w = W_MAX * 0.85
  private accD = 0
  private accT = 0

  constructor(x: number, y: number, t: number) {
    this.bx = this.px = this.wx = x
    this.by = this.py = this.wy = y
    this.pt = this.wt = t
    this.c0 = { x, y, t }
    this.dabs.push({ x, y, t, w: this.w })
  }

  get full() {
    return this.dabs.length >= MAX_DABS
  }

  get length() {
    return (this.dabs.length - 1) * STEP
  }

  add(x: number, y: number, t: number) {
    // Speed off the raw hand, pooled over a few ms so coalesced samples
    // with near-identical timestamps cannot spike it.
    this.accD += Math.hypot(x - this.px, y - this.py)
    this.accT += Math.max(0, t - this.pt)
    if (this.accT >= 8) {
      const now = this.accD / (this.accT / 1000)
      this.v += (now - this.v) * (1 - Math.exp(-this.accT / TAU_V))
      this.accD = 0
      this.accT = 0
    }
    this.px = x
    this.py = y
    this.pt = t

    const dx = x - this.bx
    const dy = y - this.by
    const far = Math.hypot(dx, dy)
    if (far <= LAZY) return
    const pull = (far - LAZY) / far
    this.bx += dx * pull
    this.by += dy * pull
    const c = this.c1 ?? this.c0
    if (Math.hypot(this.bx - c.x, this.by - c.y) >= STEP) this.knot(this.bx, this.by, t)
  }

  // The brush trails the hand by LAZY. On lift it runs out to where the
  // hand actually left the paper, so the stroke ends where you ended it.
  end() {
    const c = this.c1 ?? this.c0
    if (Math.hypot(this.px - c.x, this.py - c.y) > STEP * 0.5) this.knot(this.px, this.py, this.pt)
    const last = this.c1 ?? this.c0
    this.walk(last.x, last.y, last.t)
    const tail = this.dabs[this.dabs.length - 1]
    if (Math.hypot(last.x - tail.x, last.y - tail.y) > STEP * 0.25) this.drop(last.x, last.y, last.t)
  }

  // Dabs that are not committed yet: from the walker out to the hand. Drawn
  // while the stroke is live so the tip sits under the pointer with no lag.
  tip(): Dab[] {
    const out: Dab[] = []
    let x = this.wx
    let y = this.wy
    let carry = this.carry
    const leg = (tx: number, ty: number) => {
      const dx = tx - x
      const dy = ty - y
      const d = Math.hypot(dx, dy)
      let done = 0
      while (d > 0 && carry + (d - done) >= STEP) {
        done += STEP - carry
        carry = 0
        out.push({ x: x + (dx * done) / d, y: y + (dy * done) / d, t: this.pt, w: this.w })
      }
      carry += d - done
      x = tx
      y = ty
    }
    if (this.c1) leg(this.c1.x, this.c1.y)
    leg(this.bx, this.by)
    leg(this.px, this.py)
    if (carry > STEP * 0.25 || out.length === 0) out.push({ x: this.px, y: this.py, t: this.pt, w: this.w })
    return out
  }

  private knot(x: number, y: number, t: number) {
    if (!this.c1) {
      this.c1 = { x, y, t }
      this.walk((this.c0.x + x) / 2, (this.c0.y + y) / 2, (this.c0.t + t) / 2)
      return
    }
    // From the midpoint the walker stands on, round the last knot, to the
    // midpoint of the new leg.
    const a = this.c1
    const sx = this.wx
    const sy = this.wy
    const st = this.wt
    const mx = (a.x + x) / 2
    const my = (a.y + y) / 2
    const mt = (a.t + t) / 2
    const span = Math.hypot(a.x - sx, a.y - sy) + Math.hypot(mx - a.x, my - a.y)
    const n = Math.max(2, Math.ceil(span / (STEP * 0.6)))
    for (let i = 1; i <= n; i++) {
      const u = i / n
      const k = 1 - u
      this.walk(
        k * k * sx + 2 * k * u * a.x + u * u * mx,
        k * k * sy + 2 * k * u * a.y + u * u * my,
        st + (mt - st) * u,
      )
    }
    this.c0 = a
    this.c1 = { x, y, t }
  }

  private walk(x: number, y: number, t: number) {
    const dx = x - this.wx
    const dy = y - this.wy
    const d = Math.hypot(dx, dy)
    if (d > 0) {
      const t0 = this.wt
      let done = 0
      while (this.carry + (d - done) >= STEP) {
        done += STEP - this.carry
        this.carry = 0
        const f = done / d
        this.drop(this.wx + dx * f, this.wy + dy * f, t0 + (t - t0) * f)
      }
      this.carry += d - done
    }
    this.wx = x
    this.wy = y
    this.wt = t
  }

  private drop(x: number, y: number, t: number) {
    if (this.dabs.length >= MAX_DABS) return
    this.w += (widthFor(this.v) - this.w) * 0.14
    this.dabs.push({ x, y, t, w: this.w })
  }
}

// Outlines to fill for dabs[from..]: STREAKS + 1 bands laid side by side
// across the stroke. Each polygon runs up one edge and back down the other,
// flattened as [x0, y0, x1, y1, …]. All bands wind the same way, so one
// nonzero fill takes their union and a stroke that crosses itself stays
// solid where it crosses.
export function ribbons(dabs: Dab[], seed: number, from = 0, stride = 1): number[][] {
  const n = dabs.length
  const total = (n - 1) * STEP
  const still = n <= 3 && n > 0 && Math.hypot(dabs[n - 1].x - dabs[0].x, dabs[n - 1].y - dabs[0].y) < STEP * 0.5
  if (n - from < 2 || still) {
    // The brush has touched but not moved: a speck of ink.
    const p = dabs[n - 1]
    if (!p) return []
    const r = H_MIN * 1.6
    const dot: number[] = []
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      dot.push(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r)
    }
    return [dot]
  }

  // Where each streak sits across the brush, how wide it can open and how
  // dry the brush must be before it does.
  const at: number[] = []
  const open: number[] = []
  const shy: number[] = []
  const phase: number[] = []
  for (let k = 0; k < STREAKS; k++) {
    at.push(-0.6 + 0.4 * k + (rand(seed, k, 1) - 0.5) * 0.16)
    open.push(0.07 + 0.07 * rand(seed, k, 2))
    shy.push(0.18 + 0.3 * rand(seed, k, 3))
    phase.push(rand(seed, k, 4) * 100)
  }

  const idx: number[] = []
  for (let i = from; i < n; i += stride) idx.push(i)
  if (idx[idx.length - 1] !== n - 1) idx.push(n - 1)
  const m = idx.length

  const cx = new Float64Array(m)
  const cy = new Float64Array(m)
  const hx = new Float64Array(m) // normal × half-width
  const hy = new Float64Array(m)
  const gap = new Float64Array(m * STREAKS)
  let tx = 1
  let ty = 0
  for (let j = 0; j < m; j++) {
    const i = idx[j]
    const p = dabs[i]
    const a = dabs[Math.max(0, i - 2)]
    const b = dabs[Math.min(n - 1, i + 2)]
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy)
    if (len > 1e-9) {
      tx = dx / len
      ty = dy / len
    }
    const s = i * STEP
    const tin = 0.16 + 0.84 * Math.sin((clamp01(s / TAPER_IN) * Math.PI) / 2)
    const tout = 0.07 + 0.93 * Math.sin((clamp01((total - s) / TAPER_OUT) * Math.PI) / 2)
    const h = Math.max(H_MIN, 0.5 * p.w * tin * tout)
    cx[j] = p.x
    cy[j] = p.y
    hx[j] = -ty * h
    hy[j] = tx * h

    // Dry when fast, drier the further the brush has travelled.
    const wet = clamp01((p.w - W_MIN) / (W_MAX - W_MIN))
    const dry = clamp01(0.9 * (1 - wet) + 0.5 * Math.min(1, s / 2.4) - 0.22)
    for (let k = 0; k < STREAKS; k++) {
      const u = s / 0.09 + phase[k]
      const cell = Math.floor(u)
      const f = smooth(u - cell)
      const noise = rand(seed, k * 7 + 11, cell) * (1 - f) + rand(seed, k * 7 + 11, cell + 1) * f
      gap[j * STREAKS + k] = open[k] * smooth((dry * (0.7 + 0.6 * noise) - shy[k]) / 0.3)
    }
  }

  const out: number[][] = []
  for (let band = 0; band <= STREAKS; band++) {
    const poly: number[] = new Array(m * 4)
    for (let j = 0; j < m; j++) {
      const hi = band === STREAKS ? 1 : at[band] - gap[j * STREAKS + band] + LAP
      const lo = band === 0 ? -1 : at[band - 1] + gap[j * STREAKS + band - 1] - LAP
      poly[j * 2] = cx[j] + hx[j] * hi
      poly[j * 2 + 1] = cy[j] + hy[j] * hi
      const back = (2 * m - 1 - j) * 2
      poly[back] = cx[j] + hx[j] * lo
      poly[back + 1] = cy[j] + hy[j] * lo
    }
    out.push(poly)
  }
  return out
}

// The same outlines as an SVG path, in a 0..1000 box.
export function toPath(polys: number[][]): string {
  let d = ""
  for (const p of polys) {
    for (let i = 0; i < p.length; i += 2) {
      d += `${i === 0 ? "M" : "L"}${(p[i] * 1000).toFixed(1)} ${(p[i + 1] * 1000).toFixed(1)}`
    }
    d += "Z"
  }
  return d
}
