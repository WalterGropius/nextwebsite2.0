// Painting a live stroke for /games/line, with or without fading ink.
//
// The same way /games/enso paints its circles (the brush and its ribbons
// are shared from there); the fade is set shorter here, because a line is
// over much sooner than a circle and should still lose its beginning.

import { ribbons, STEP, type Dab } from "../enso/brush"

const HOLD_MS = 110 // fresh ink stays this long on a fading sheet…
const FADE_MS = 260 // …then takes this long to go
const TAIL_KEEP = 0.14 // however fast the hand, no more line than this stays in view
const TAIL_FADE = 0.14
const TIP_KEEP = 0.05 // the last bit of line never fades, so a resting brush still shows
const TIP_FADE = 0.05
const RUB_R = 0.07 // radius of the soft rubber that takes the old ink off
const RUB_EVERY = 3 // one rub every so many dabs

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)

// A soft round rubber: full strength in the middle, nothing at the rim.
let rubber: HTMLCanvasElement | null = null
function getRubber() {
  if (rubber) return rubber
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  if (g) {
    const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32)
    for (let i = 0; i <= 8; i++) {
      const r = i / 8
      soft.addColorStop(r, `rgba(0,0,0,${((1 - r * r) * (1 - r * r)).toFixed(4)})`)
    }
    g.fillStyle = soft
    g.fillRect(0, 0, 64, 64)
  }
  rubber = c
  return c
}

// Paint a stroke onto a square canvas `side` device pixels wide. With `now`
// set the ink is fading: only the last moment of the line is laid down, and
// the rubber then takes it off towards the old end, a little at a time.
// Rubbing out, rather than painting pale, keeps the edge of the fading
// stroke as crisp as the fresh part.
export function paint(
  ctx: CanvasRenderingContext2D,
  side: number,
  dabs: Dab[],
  seed: number,
  ink: string,
  now: number | null,
) {
  ctx.globalCompositeOperation = "source-over"
  ctx.globalAlpha = 1
  ctx.clearRect(0, 0, side, side)
  ctx.fillStyle = ink

  const lay = (from: number) => {
    ctx.beginPath()
    for (const poly of ribbons(dabs, seed, from)) {
      ctx.moveTo(poly[0] * side, poly[1] * side)
      for (let i = 2; i < poly.length; i += 2) ctx.lineTo(poly[i] * side, poly[i + 1] * side)
      ctx.closePath()
    }
    ctx.fill()
  }
  if (now === null) {
    lay(0)
    return
  }

  // How much of its ink dab i still has. Never falls along the line.
  const n = dabs.length
  const total = (n - 1) * STEP
  const left = (i: number) => {
    const behind = total - i * STEP
    if (behind <= TIP_KEEP) return 1
    const age = now - dabs[i].t
    const byTime = age <= HOLD_MS ? 1 : Math.pow(clamp01(1 - (age - HOLD_MS) / FADE_MS), 1.5)
    const byReach = clamp01(1 - (behind - TAIL_KEEP) / TAIL_FADE)
    const byTip = clamp01(1 - (behind - TIP_KEEP) / TIP_FADE)
    return Math.max(Math.min(byTime, byReach), byTip)
  }
  let from = 0
  while (from < n - 1 && left(from) <= 0.004) from++
  lay(from)

  // Any point of the line sits under about `stack` rubs' worth of rubber,
  // so each rub takes only its share and the fade comes out as a smooth
  // run. It starts a little before the cut end so that end is gone.
  const stack = ((16 / 15) * RUB_R) / (RUB_EVERY * STEP)
  const size = RUB_R * 2 * side
  const soft = getRubber()
  ctx.globalCompositeOperation = "destination-out"
  for (let i = Math.max(0, from - Math.ceil(RUB_R / STEP)); i < n; i += RUB_EVERY) {
    const a = left(i)
    if (a >= 0.999) break
    ctx.globalAlpha = a <= 0.004 ? 1 : 1 - Math.pow(a, 1 / stack)
    ctx.drawImage(soft, dabs[i].x * side - size / 2, dabs[i].y * side - size / 2, size, size)
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = "source-over"
}
