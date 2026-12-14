// Shared bookkeeping for the trainer (/games). Each drill keeps its own
// best score under `<slug>.best`; on top of that every finished run is
// appended to one small log, so the hub can show a practice streak, the
// stamp card and a sparkline of recent scores per drill.
//
// Everything lives in localStorage and every access is guarded: with
// storage blocked the drills still play, they just don't remember.

export type Run = {
  /** drill slug, e.g. "hueshift" */
  s: string
  /** final score of the run */
  v: number
  /** when it finished, ms since epoch */
  t: number
  /** optional mode inside the drill, e.g. "calm" / "speed" */
  m?: string
}

const LOG_KEY = "trainer.log"
const MAX_RUNS = 400

export function readLog(): Run[] {
  try {
    const raw = window.localStorage.getItem(LOG_KEY)
    if (!raw) return []
    const data = JSON.parse(raw)
    if (!Array.isArray(data)) return []
    return data.filter(
      (r): r is Run =>
        !!r && typeof r.s === "string" && Number.isFinite(r.v) && Number.isFinite(r.t),
    )
  } catch {
    return []
  }
}

/** Record a finished run. Call it once, when a drill reaches its results. */
export function logRun(slug: string, score: number, mode?: string) {
  if (!Number.isFinite(score)) return
  try {
    const log = readLog()
    const run: Run = { s: slug, v: Math.round(score * 10) / 10, t: Date.now() }
    if (mode) run.m = mode
    log.push(run)
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log.slice(-MAX_RUNS)))
    window.dispatchEvent(new Event("trainer:run"))
  } catch {
    /* storage blocked or full: the run still counted on screen */
  }
}

export function loadBest(key: string): number {
  try {
    const n = Number(window.localStorage.getItem(key))
    return Number.isFinite(n) ? n : 0
  } catch {
    return 0
  }
}

export function saveBest(key: string, n: number) {
  try {
    window.localStorage.setItem(key, String(n))
  } catch {
    /* no-op */
  }
}

/** The short feedback sounds in /public: correct.wav, incorrect.wav, nb.wav, wow.wav */
export function playSfx(path: string, volume = 0.5) {
  try {
    const a = new Audio(path)
    a.volume = volume
    a.play().catch(() => {})
  } catch {
    /* no-op */
  }
}

// Local calendar day, so a streak follows the visitor's own midnight.
export function dayKey(t: number): string {
  const d = new Date(t)
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${d.getFullYear()}-${m}-${day}`
}

/** Consecutive days with at least one run, counting back from today (or yesterday). */
export function streakOf(log: Run[], now = Date.now()): number {
  const days = new Set(log.map((r) => dayKey(r.t)))
  if (days.size === 0) return 0
  const DAY = 86_400_000
  let cursor = now
  if (!days.has(dayKey(cursor))) {
    cursor -= DAY
    if (!days.has(dayKey(cursor))) return 0
  }
  let n = 0
  while (days.has(dayKey(cursor))) {
    n += 1
    cursor -= DAY
  }
  return n
}

/** The last `count` scores for one drill, oldest first. */
export function recentScores(log: Run[], slug: string, count = 12): number[] {
  return log
    .filter((r) => r.s === slug)
    .slice(-count)
    .map((r) => r.v)
}
