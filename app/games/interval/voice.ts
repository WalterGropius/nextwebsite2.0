// The sound of /games/interval: the same soft voice as /games/pitch (a sine
// with a quiet octave and a quieter twelfth, raised-cosine edges, nothing
// loaded), with one thing added: two notes can be struck at exactly the
// same instant on the audio clock, a little softer each, so a pair sounded
// together is no louder than a pair played in turn.

export const GAP_MS = 250 // silence between two notes played in turn

const LEVEL = 0.18 // peak output of one note; the wave itself is normalised to 1
const CHORD = 0.72 // each note of a pair sounded together
const ATTACK = 0.02 // seconds
const RELEASE = 0.09
const PARTIALS = [0, 1, 0.16, 0.05] // sine terms: none at dc, fundamental, octave, twelfth

type Ctor = typeof AudioContext

function ctor(): Ctor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export const audioSupported = () => ctor() !== null

// Loudness over the life of one note: rise, a slight settle, fall. One point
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

export interface Voice {
  /** Wake the context. Call it from a user gesture. */
  resume(): void
  /**
   * Play notes of `noteMs` each, the first `delayMs` from now: one after the
   * other with GAP_MS between them, or all on the same instant.
   */
  play(freqs: number[], delayMs: number, noteMs: number, together?: boolean): void
  /** Silence whatever is sounding or still queued. */
  hush(): void
  /** Roughly how far the speakers run behind the clock. */
  lagMs(): number
  /** Fade out and hand the audio device back. */
  close(): void
}

interface Note {
  osc: OscillatorNode
  tap: GainNode
  at: number
}

/** Build the audio graph. Only call this from a user gesture. */
export function createVoice(): Voice | null {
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

  const live = new Set<Note>()
  let closed = false

  const note = (freq: number, at: number, ms: number, level: number) => {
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

    const tap = ctx.createGain() // sets the level, and cuts a note short
    tap.gain.value = level
    osc.connect(env)
    env.connect(tap)
    tap.connect(master)
    osc.start(at)
    osc.stop(at + dur + 0.02)

    const v: Note = { osc, tap, at }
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
          v.tap.gain.setValueAtTime(v.tap.gain.value, now)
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
    play(freqs, delayMs, noteMs, together = false) {
      if (closed) return
      // read the clock once, so notes meant to coincide really do
      const first = ctx.currentTime + Math.max(30, delayMs) / 1000
      const level = together && freqs.length > 1 ? CHORD : 1
      freqs.forEach((f, i) => note(f, together ? first : first + (i * (noteMs + GAP_MS)) / 1000, noteMs, level))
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
