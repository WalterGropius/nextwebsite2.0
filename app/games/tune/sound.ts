// The sound of /games/tune: two synthesised strings on the Web Audio clock.
// Nothing is loaded.
//
// A string is one oscillator. Its tone is a stack of exact harmonics (a
// soft sawtooth cut off after `harmonics` partials, or a plain sine when
// that is 1), so two strings a few cents apart beat against each other on
// every partial, and a plainer tone gives the ear less to hold on to. Each
// note rises on a raised cosine, settles like a plucked string and is
// released the same way, so there are no clicks. The string called "mine"
// can be retuned while it rings: its pitch glides to the new value over a
// few milliseconds.

export type Who = "ref" | "mine"

const ATTACK = 0.025 // seconds
const RELEASE = 0.14
const GLIDE = 0.012 // time constant of a retune

type Ctor = typeof AudioContext

function ctor(): Ctor | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as { AudioContext?: Ctor; webkitAudioContext?: Ctor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

export const stringsSupported = () => ctor() !== null

// A bright tone reads louder than a sine at the same peak. Even them out.
const loudness = (harmonics: number) => 0.2 - 0.008 * (Math.min(8, Math.max(1, harmonics)) - 1)

// Loudness over the life of one note. A point every 4 ms, 0 at both ends.
const curves = new Map<number, Float32Array>()
function envelope(ms: number): Float32Array {
  const key = Math.round(ms)
  const cached = curves.get(key)
  if (cached) return cached
  const dur = key / 1000
  const n = Math.max(64, Math.round(key / 4) + 1)
  const curve = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1)) * dur
    const rise = t < ATTACK ? 0.5 - 0.5 * Math.cos((Math.PI * t) / ATTACK) : 1
    const left = dur - t
    const fall = left < RELEASE ? 0.5 - 0.5 * Math.cos((Math.PI * left) / RELEASE) : 1
    const settle = 0.62 + 0.38 * Math.exp(-Math.max(0, t - ATTACK) / 0.7)
    curve[i] = rise * fall * settle
  }
  curve[0] = 0
  curve[n - 1] = 0
  curves.set(key, curve)
  return curve
}

export interface Pluck {
  who: Who
  hz: number
  /** when it starts, in ms from now */
  delayMs: number
  /** how long it rings */
  ms: number
  /** 1 unless it shares the air with another string */
  level?: number
}

export interface Strings {
  /** Wake the context. Call it from a user gesture. */
  resume(): void
  /** Stop the clock and let the audio device rest (the tab went away). */
  suspend(): void
  /**
   * Sound one or more strings. The clock is read once for the whole call,
   * so two strings with the same delay start on exactly the same instant.
   */
  pluck(notes: Pluck[], harmonics: number): void
  /** Glide every "mine" string that rings, or is about to, to a new pitch. */
  retune(hz: number): void
  /** Silence whatever is sounding or still queued. */
  hush(): void
  /** Roughly how far the speakers run behind the clock. */
  lagMs(): number
  /** Fade out and hand the audio device back. */
  close(): void
}

interface Voice {
  who: Who
  osc: OscillatorNode
  tap: GainNode
  at: number
}

/** Build the audio graph. Only call this from a user gesture. */
export function createStrings(): Strings | null {
  const AC = ctor()
  if (!AC) return null

  let ctx: AudioContext
  let master: GainNode
  try {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 1
    master.connect(ctx.destination)
  } catch {
    return null
  }

  const waves = new Map<number, PeriodicWave | null>()
  const waveFor = (harmonics: number): PeriodicWave | null => {
    const h = Math.min(16, Math.max(1, Math.round(harmonics)))
    if (h === 1) return null // the oscillator's own sine
    if (waves.has(h)) return waves.get(h) ?? null
    let wave: PeriodicWave | null = null
    try {
      const imag = new Float32Array(h + 1)
      for (let k = 1; k <= h; k++) imag[k] = 1 / Math.pow(k, 1.3)
      wave = ctx.createPeriodicWave(new Float32Array(h + 1), imag)
    } catch {
      wave = null // a plain sine will do
    }
    waves.set(h, wave)
    return wave
  }

  const live = new Set<Voice>()
  let closed = false

  const string = ({ who, hz, ms, level = 1 }: Pluck, at: number, harmonics: number) => {
    const dur = ms / 1000
    const osc = ctx.createOscillator()
    const wave = waveFor(harmonics)
    if (wave) osc.setPeriodicWave(wave)
    osc.frequency.value = hz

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

    const tap = ctx.createGain() // sets the level, and cuts a voice short
    tap.gain.value = loudness(harmonics) * level
    osc.connect(env)
    env.connect(tap)
    tap.connect(master)
    osc.start(at)
    osc.stop(at + dur + 0.03)

    const v: Voice = { who, osc, tap, at }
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
    suspend() {
      if (closed) return
      hush()
      // let the short fade finish first
      window.setTimeout(() => {
        if (closed || typeof document === "undefined" || !document.hidden) return
        try {
          void ctx.suspend().catch(() => {})
        } catch {
          /* no-op */
        }
      }, 80)
    },
    pluck(notes, harmonics) {
      if (closed) return
      const now = ctx.currentTime
      notes.forEach((n) => string(n, now + Math.max(30, n.delayMs) / 1000, harmonics))
    },
    retune(hz) {
      if (closed) return
      const now = ctx.currentTime
      live.forEach((v) => {
        if (v.who !== "mine") return
        try {
          v.osc.frequency.setTargetAtTime(hz, now, GLIDE)
        } catch {
          /* no-op */
        }
      })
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
