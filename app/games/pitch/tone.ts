// The whole sound of /games/pitch: one soft synthesised voice on the Web
// Audio clock. Nothing is loaded.
//
// A tone is a sine with a quiet octave and a quieter twelfth on top, so it
// still speaks on small speakers. Every partial is an exact multiple of the
// fundamental, so a pair of tones differs by the same number of cents all
// the way up. A raised-cosine attack and release keep the edges free of
// clicks, and nothing rings on into the next tone.

export const TONE_MS = 450
export const GAP_MS = 250

const LEVEL = 0.18 // peak output; the wave itself is normalised to 1
const ATTACK = 0.02 // seconds
const RELEASE = 0.09
const PARTIALS = [0, 1, 0.16, 0.05] // sine terms: none at dc, fundamental, octave, twelfth

/** An interval in cents as a frequency ratio. 1200 cents double the frequency. */
export const centsToRatio = (cents: number) => Math.pow(2, cents / 1200)

type Ctor = typeof AudioContext

function ctor(): Ctor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export const audioSupported = () => ctor() !== null

// Loudness over the life of one tone: rise, a slight settle, fall. One point
// per millisecond, 0 at both ends.
const curves = new Map<number, Float32Array>()
function envelope(ms: number): Float32Array {
  const cached = curves.get(ms)
  if (cached) return cached
  const dur = ms / 1000
  const n = Math.max(32, Math.round(ms) + 1)
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * dur
    const rise = t < ATTACK ? 0.5 - 0.5 * Math.cos((Math.PI * t) / ATTACK) : 1
    const left = dur - t
    const fall = left < RELEASE ? 0.5 - 0.5 * Math.cos((Math.PI * left) / RELEASE) : 1
    const settle = 0.84 + 0.16 * Math.exp(-Math.max(0, t - ATTACK) / 0.15)
    curve[i] = rise * fall * settle
  }
  curve[0] = 0
  curve[n - 1] = 0
  curves.set(ms, curve)
  return curve
}

export interface Engine {
  /** Wake the context. Call it from a user gesture. */
  resume(): void
  /** Play tones one after the other, the first `delayMs` from now. */
  play(freqs: number[], delayMs: number, toneMs?: number): void
  /** Silence whatever is sounding or still queued. */
  hush(): void
  /** Roughly how far the speakers run behind the clock. */
  lagMs(): number
  /** Fade out and hand the audio device back. */
  close(): void
}

interface Voice {
  osc: OscillatorNode
  tap: GainNode
  at: number
}

/** Build the audio graph. Only call this from a user gesture. */
export function createEngine(): Engine | null {
  const AC = ctor()
  if (!AC) return null

  let ctx: AudioContext
  let master: GainNode
  let wave: PeriodicWave | null = null
  try {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = LEVEL
    master.connect(ctx.destination)
  } catch {
    return null
  }
  try {
    wave = ctx.createPeriodicWave(new Float32Array(PARTIALS.length), new Float32Array(PARTIALS))
  } catch {
    wave = null // a plain sine will do
  }

  const live = new Set<Voice>()
  let closed = false

  const voice = (freq: number, at: number, ms: number) => {
    const dur = ms / 1000
    const osc = ctx.createOscillator()
    if (wave) osc.setPeriodicWave(wave)
    osc.frequency.value = freq

    const env = ctx.createGain()
    env.gain.value = 0
    try {
      env.gain.setValueCurveAtTime(envelope(ms), at, dur)
    } catch {
      // a browser that refuses the curve still gets clean straight fades
      env.gain.setValueAtTime(0, at)
      env.gain.linearRampToValueAtTime(1, at + ATTACK)
      env.gain.setValueAtTime(1, at + dur - RELEASE)
      env.gain.linearRampToValueAtTime(0, at + dur)
    }
    try {
      env.gain.setValueAtTime(0, at + dur) // and stay shut afterwards
    } catch {
      /* the envelope already ends at zero */
    }

    const tap = ctx.createGain() // only touched to cut a voice short
    osc.connect(env)
    env.connect(tap)
    tap.connect(master)
    osc.start(at)
    osc.stop(at + dur + 0.02)

    const v: Voice = { osc, tap, at }
    live.add(v)
    osc.onended = () => {
      live.delete(v)
      try {
        tap.disconnect()
      } catch {
        /* no-op */
      }
    }
  }

  const hush = () => {
    const now = ctx.currentTime
    live.forEach((v) => {
      try {
        if (v.at > now) {
          v.tap.disconnect() // not sounding yet: drop it
          v.osc.stop()
        } else {
          v.tap.gain.setValueAtTime(1, now)
          v.tap.gain.linearRampToValueAtTime(0, now + 0.03)
          v.osc.stop(now + 0.04)
        }
      } catch {
        /* already gone */
      }
    })
    live.clear()
  }

  return {
    resume() {
      if (closed || ctx.state === "running") return
      try {
        void ctx.resume().catch(() => {})
      } catch {
        /* no-op */
      }
    },
    play(freqs, delayMs, toneMs = TONE_MS) {
      if (closed) return
      const first = ctx.currentTime + Math.max(30, delayMs) / 1000
      freqs.forEach((f, i) => voice(f, first + (i * (toneMs + GAP_MS)) / 1000, toneMs))
    },
    hush,
    lagMs() {
      const s = ctx.outputLatency || ctx.baseLatency || 0
      return Math.min(250, Math.max(0, s * 1000))
    },
    close() {
      if (closed) return
      closed = true
      hush()
      // let the short fade finish before pulling the plug
      window.setTimeout(() => {
        try {
          void ctx.close().catch(() => {})
        } catch {
          /* no-op */
        }
      }, 80)
    },
  }
}
