"use client"

// Life — one step of Conway's Game of Life, worked out in your head.
//
// Two grids. One shows the cells alive now; the other is an empty copy on
// which you mark the cells that will be alive one generation later. Check,
// and the answer grid is marked up: right cells stay solid, missed ones
// appear as a dashed box, cells that should be empty are crossed out, and
// the first grid shows the live-neighbour count of every cell you got wrong.
// A clean grid moves you up a level (5 × 5 presets, then soups, then 6 × 6
// and 7 × 7 with a generous clock); three or more cells off moves you down.
// Eight rounds. A clean grid is worth all of the round's points, a nearly
// right one at most 60 %. The rule and the dealing live in ./lib.ts.

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react"
import { GameShell } from "@/components/game-shell"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick as pickLang } from "@/lib/i18n/localize"
import { loadBest, logRun, playSfx, saveBest } from "@/lib/trainer"
import { C, fill } from "./copy"
import {
  LEVELS,
  TOTAL_ROUNDS,
  grade,
  makePuzzle,
  neighbours,
  nextLevel,
  roundScore,
  type Cells,
  type Grade,
  type Puzzle,
} from "./lib"

const SLUG = "life"
const BEST_KEY = "life.best"
const BIG_VERSION = "https://life3d-woad.vercel.app"
const STILL_CHANCE = 0.3 // the first-level round is sometimes a still life, once per run
const KEY_GUARD_MS = 400 // a held or doubled enter never skips the marked-up grid
const RESTART_GUARD_MS = 600 // the key or tap that ended a run doesn't also start the next
const GREEN = "#3a9d4e"
const RED = "var(--vermilion, #ee4a44)"
const INK = "var(--ink)"
const PAPER = "var(--surface-dark)"
const LINE = "color-mix(in srgb, var(--ink) 30%, var(--surface-dark))"

interface Result extends Grade {
  score: number
  timedOut: boolean
}

interface Pos {
  r: number
  c: number
}

const MOVES: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

// Czech counts 2–4 differently from 5 and up; English and French don't care.
const offLabel = (n: number) => (n === 1 ? C.offOne : n < 5 ? C.offFew : C.offMany)

const within = (e: KeyboardEvent, selector: string) =>
  !!(e.target as HTMLElement | null)?.closest?.(selector)
// A focused link or button keeps its own enter and space.
const onControl = (e: KeyboardEvent) => within(e, "a,button,summary,[role='button']")
// And nothing here listens while someone is typing somewhere.
const typing = (e: KeyboardEvent) => within(e, "input,textarea,select,[contenteditable='true']")
// Pointer presses don't move focus onto the drill's own buttons, so the
// keys keep working on the grid after a click or a tap.
const keepFocus = (e: MouseEvent) => e.preventDefault()

export default function LifePage() {
  const t = useT()
  const { lang } = useI18n()
  const p = (l: Parameters<typeof pickLang>[0]) => pickLang(l, lang)

  const [stage, setStage] = useState<"intro" | "playing" | "results">("intro")
  const [index, setIndex] = useState(0)
  const [level, setLevel] = useState(1) // the level the next grid is dealt at
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null)
  const [marked, setMarked] = useState<Cells>([])
  const [result, setResult] = useState<Result | null>(null)
  const [score, setScore] = useState(0)
  const [cleanCount, setCleanCount] = useState(0)
  const [largest, setLargest] = useState(0)
  const [best, setBest] = useState(0)
  const [isNewBest, setIsNewBest] = useState(false)
  const [cursor, setCursor] = useState<Pos>({ r: 2, c: 2 })
  const [kbd, setKbd] = useState(false) // the cursor ring only shows once the keys are in use

  // Where the run stands, updated the moment it changes. State only catches
  // up at the next render, and the clock, a key and a tap can all land
  // before that; each of them checks this first, so a grid is graded once
  // and a run is finished (and logged) once.
  const phase = useRef<"idle" | "marking" | "checked" | "done">("idle")
  const dealt = useRef<Puzzle | null>(null) // the grid on the table, and
  const marks = useRef<Cells>([]) // the marks on it, for the same reason
  const finishedAt = useRef(0)
  const stillUsed = useRef(false)
  const checkedAt = useRef(0)
  const barRef = useRef<HTMLDivElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => setBest(loadBest(BEST_KEY)), [])

  const deal = useCallback((lv: number) => {
    const allowStill = !stillUsed.current && Math.random() < STILL_CHANCE
    const pz = makePuzzle(lv, Math.random, allowStill)
    if (pz.still) stillUsed.current = true
    phase.current = "marking"
    dealt.current = pz
    marks.current = new Array(pz.n * pz.n).fill(0)
    setPuzzle(pz)
    setMarked(marks.current)
    setResult(null)
    const mid = Math.floor(pz.n / 2)
    setCursor({ r: mid, c: mid })
  }, [])

  const start = useCallback(() => {
    if (phase.current === "marking" || phase.current === "checked") return
    if (performance.now() - finishedAt.current < RESTART_GUARD_MS) return
    stillUsed.current = false
    setScore(0)
    setCleanCount(0)
    setLargest(0)
    setIndex(0)
    setLevel(1)
    setIsNewBest(false)
    deal(1)
    setStage("playing")
    requestAnimationFrame(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      boardRef.current?.scrollIntoView({ behavior: calm ? "instant" : "smooth", block: "start" })
    })
  }, [deal])

  const finish = useCallback((finalScore: number) => {
    finishedAt.current = performance.now()
    const prev = loadBest(BEST_KEY)
    if (finalScore > prev) {
      saveBest(BEST_KEY, finalScore)
      setBest(finalScore)
      setIsNewBest(prev > 0)
    } else setBest(prev)
    logRun(SLUG, finalScore)
    setStage("results")
  }, [])

  const toggle = useCallback((i: number) => {
    if (phase.current !== "marking") return
    const next = marks.current.slice()
    next[i] = next[i] ? 0 : 1
    marks.current = next
    setMarked(next)
  }, [])

  const clear = useCallback(() => {
    if (phase.current !== "marking") return
    marks.current = marks.current.map(() => 0)
    setMarked(marks.current)
  }, [])

  const check = useCallback((timedOut = false) => {
    const pz = dealt.current
    if (!pz || phase.current !== "marking") return
    phase.current = "checked"
    const g = grade(pz.next, marks.current)
    const points = roundScore(pz.level, g)
    checkedAt.current = performance.now()
    setResult({ ...g, score: points, timedOut })
    setScore((s) => s + points)
    setLevel(nextLevel(pz.level, g.wrong))
    if (g.perfect) {
      setCleanCount((n) => n + 1)
      setLargest((n) => Math.max(n, pz.n))
      playSfx("/correct.wav", 0.4)
    } else playSfx(timedOut ? "/nb.wav" : "/incorrect.wav", g.wrong <= 2 ? 0.2 : 0.35)
  }, [])

  const advance = useCallback(() => {
    if (!result || phase.current !== "checked") return
    if (performance.now() - checkedAt.current < KEY_GUARD_MS) return
    const next = index + 1
    if (next >= TOTAL_ROUNDS) {
      phase.current = "done"
      finish(score)
      return
    }
    setIndex(next)
    deal(level)
  }, [result, index, score, level, finish, deal])

  // The clock (levels on 6 × 6 and up). Time out = check the grid as it stands.
  const seconds = puzzle ? LEVELS[puzzle.level - 1].seconds : 0
  useEffect(() => {
    if (stage !== "playing" || !puzzle || result || !seconds) return
    const total = seconds * 1000
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const left = Math.max(0, total - (now - t0))
      if (barRef.current) barRef.current.style.transform = `scaleX(${left / total})`
      if (left <= 0) check(true)
      else raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stage, puzzle, result, seconds, check])

  // Keyboard: arrows move the cursor, space marks, enter checks; enter or
  // space also start, restart and step past the marked-up grid.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return
      const go = e.key === "Enter" || e.key === " "
      if (stage !== "playing") {
        if (go && !onControl(e)) {
          e.preventDefault()
          if (!e.repeat) start()
        }
        return
      }
      if (!puzzle) return
      if (result) {
        if (go && !onControl(e)) {
          e.preventDefault()
          if (!e.repeat) advance()
        }
        return
      }
      const move = MOVES[e.key]
      if (move) {
        e.preventDefault()
        const last = puzzle.n - 1
        setCursor((c) => ({
          r: Math.max(0, Math.min(last, c.r + move[0])),
          c: Math.max(0, Math.min(last, c.c + move[1])),
        }))
        setKbd(true)
      } else if (go && !onControl(e)) {
        e.preventDefault()
        if (e.repeat) return
        if (e.key === "Enter") check()
        else {
          setKbd(true)
          toggle(cursor.r * puzzle.n + cursor.c)
        }
      }
    }
    // Some browsers click a focused button when space comes back up.
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === " " && stage === "playing" && !onControl(e) && !typing(e)) e.preventDefault()
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("keyup", onKeyUp)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("keyup", onKeyUp)
    }
  }, [stage, puzzle, result, cursor, start, advance, toggle, check])

  const n = puzzle?.n ?? 5
  const liveNow = puzzle ? puzzle.now.reduce((a, b) => a + b, 0) : 0
  const lastRound = index + 1 >= TOTAL_ROUNDS

  const gridStyle = {
    display: "grid",
    gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
    gap: 1,
    background: LINE,
    // drawn outside the box, so a cell rounded half a pixel wide can't cover it
    boxShadow: `0 0 0 1.5px ${INK}`,
  } as const

  // Sizes inside a round are in px, not rem: the site's root font grows with
  // the window's width, and a round has to fit the window's height.
  const label = (text: ReactNode) => (
    <div
      className="text-[11px] uppercase leading-[1.4] tracking-[0.22em] sm:mb-[6px] sm:text-[17px]"
      style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
    >
      {text}
    </div>
  )

  // What one answer cell shows, before and after the check.
  const answerMark = (i: number): ReactNode => {
    if (!puzzle) return null
    const mine = marked[i] === 1
    if (!result) return mine ? <span className="life-fill life-pop" style={{ background: INK }} /> : null
    const truth = puzzle.next[i] === 1
    if (truth && mine) return <span className="life-fill" style={{ background: INK }} />
    if (truth) return <span className="life-fill life-missed" style={{ border: `2px dashed ${RED}` }} />
    if (mine)
      return (
        <>
          <span className="life-fill" style={{ background: INK, opacity: 0.22 }} />
          <svg aria-hidden viewBox="0 0 10 10" className="life-fill" style={{ overflow: "visible" }}>
            <path d="M1 1 9 9M9 1 1 9" stroke={RED} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </svg>
        </>
      )
    return null
  }

  // After the check the first grid explains every wrong cell: a ring, and
  // the number of live neighbours it had.
  const wrongAt = (i: number) => !!puzzle && !!result && puzzle.next[i] !== marked[i]

  const swatch = (kind: "right" | "missed" | "extra" | "count") => (
    <span
      aria-hidden
      className="relative inline-flex size-[15px] shrink-0 items-center justify-center text-[12px] leading-none sm:size-[18px] sm:text-[15px]"
      style={kind === "count" ? { border: `2px solid ${RED}`, color: INK } : undefined}
    >
      {kind === "right" && <span className="absolute inset-0" style={{ background: INK }} />}
      {kind === "missed" && <span className="absolute inset-0" style={{ border: `2px dashed ${RED}` }} />}
      {kind === "extra" && (
        <>
          <span className="absolute inset-0" style={{ background: INK, opacity: 0.22 }} />
          <svg viewBox="0 0 10 10" className="absolute inset-0 size-full">
            <path d="M1 1 9 9M9 1 1 9" stroke={RED} strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </svg>
        </>
      )}
      {kind === "count" && "3"}
    </span>
  )

  // Beside the first grid on a phone, under the verdict on a wide screen.
  const legend = (className: string) => (
    <div className={className} style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}>
      <span className="inline-flex items-center gap-[6px]">{swatch("right")} {p(C.legendRight)}</span>
      <span className="inline-flex items-center gap-[6px]">{swatch("missed")} {p(C.legendMissed)}</span>
      <span className="inline-flex items-center gap-[6px]">{swatch("extra")} {p(C.legendExtra)}</span>
      <span className="inline-flex items-center gap-[6px]">{swatch("count")} {p(C.legendCount)}</span>
    </div>
  )

  const action = (kind: "clear" | "check" | "next", onClick: () => void, children: ReactNode, solid: boolean) => (
    <button
      key={kind}
      type="button"
      data-do={kind}
      onMouseDown={keepFocus}
      onClick={onClick}
      className="life-act flex h-[46px] min-w-[112px] shrink-0 items-center justify-center gap-[8px] whitespace-nowrap px-[18px] text-[21px] leading-none sm:h-[48px] sm:min-w-[150px] sm:text-[25px]"
      style={{
        fontFamily: "var(--font-display)",
        border: `1.5px solid ${INK}`,
        background: solid ? INK : "transparent",
        color: solid ? PAPER : INK,
        touchAction: "manipulation",
      }}
    >
      {children}
    </button>
  )

  const verdict = result && puzzle && (
    <div
      data-verdict={result.perfect ? "clean" : "off"}
      className="life-rise min-w-0 text-[19px] leading-[1.15] sm:text-[30px]"
      style={{ fontFamily: "var(--font-display)", color: result.perfect ? GREEN : RED }}
    >
      {result.timedOut && !result.perfect && `${p(C.timeUp)} · `}
      {result.perfect ? p(C.perfect) : fill(p(offLabel(result.wrong)), { n: result.wrong })}{" "}
      <span style={{ color: "var(--text-muted)", fontSize: "0.72em" }}>
        +{result.score}
        {puzzle.still && result.perfect ? ` · ${p(C.stillLife)}` : ""}
      </span>
    </div>
  )

  return (
    <GameShell title={p(C.title)} blurb={p(C.blurb)}>
      <style>{CSS}</style>
      <div
        ref={boardRef}
        data-stage={stage}
        className="relative w-full scroll-mt-[96px] lg:scroll-mt-[140px]"
        style={{ minHeight: stage === "playing" ? undefined : 560 }}
      >
        {/* The inky frame is its own layer so the wobble never touches the grid. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "color-mix(in srgb, var(--surface-dark) 96%, var(--ink) 4%)",
            border: "1.5px solid var(--ink)",
            filter: "url(#ink-wobble)",
          }}
        />

        {stage === "intro" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-6 p-5 text-center sm:p-8">
            <p
              className="max-w-xl text-base sm:text-lg"
              style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
            >
              {p(C.intro)}
            </p>
            <button onClick={start} data-do="start" className="btn-primary">
              <span>{t("game.start")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>→</span>
            </button>
          </div>
        )}

        {stage === "playing" && puzzle && (
          <div className="relative flex flex-col gap-[7px] p-[10px] sm:gap-[12px] sm:p-[20px]">
            <div
              data-top
              className="flex items-baseline justify-between gap-2 whitespace-nowrap text-[11px] uppercase leading-[1.5] tracking-[0.12em] sm:text-[17px] sm:tracking-[0.26em]"
              style={{ color: "var(--text-muted)" }}
            >
              <span>{t("game.round")} {index + 1} / {TOTAL_ROUNDS}</span>
              <span>
                {p(C.level)} <strong style={{ color: INK }}>{puzzle.level}</strong> · {n} × {n}
              </span>
              <span>{t("game.score")} <strong style={{ color: INK }}>{score}</strong></span>
            </div>

            <div
              className="h-[6px] w-full"
              style={{ background: seconds ? "color-mix(in srgb, var(--ink) 12%, transparent)" : "transparent" }}
            >
              {seconds > 0 && (
                <div
                  key={index}
                  ref={barRef}
                  className="h-full w-full origin-left"
                  style={{ background: result ? "transparent" : INK, transform: "scaleX(1)" }}
                />
              )}
            </div>

            <p
              data-rules
              className="whitespace-nowrap text-center text-[4.6vw] leading-[1.25] sm:text-[min(28px,2.9vw)]"
              style={{ color: INK, fontFamily: "var(--font-display)" }}
            >
              <span className="sm:hidden">{p(C.rulesShort)}</span>
              <span className="hidden sm:inline">{p(C.rules)}</span>
            </p>

            <div className="flex flex-col items-center gap-[8px] sm:flex-row sm:items-start sm:justify-center sm:gap-[16px]">
              {/* a phone keeps the labels and the legend beside the small first grid */}
              <div className="flex w-full max-w-[272px] flex-row-reverse gap-[12px] sm:block sm:w-[min(300px,36vw)] sm:max-w-none">
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  {label(p(C.now))}
                  {result && !result.perfect && legend("flex flex-col gap-[5px] text-[14px] leading-none sm:hidden")}
                  <div className="sm:hidden">
                    {label(
                      <>
                        {p(C.next)} <span aria-hidden>↓</span>
                      </>,
                    )}
                  </div>
                </div>
                <div
                  role="img"
                  aria-label={fill(p(C.nowAria), { n: liveNow })}
                  data-grid="now"
                  data-n={n}
                  className="w-[144px] shrink-0 sm:w-full"
                  style={gridStyle}
                >
                  {puzzle.now.map((v, i) => {
                    const off = wrongAt(i)
                    const k = off ? neighbours(puzzle.now, n, Math.floor(i / n), i % n) : undefined
                    return (
                      <div
                        key={i}
                        data-alive={v}
                        data-count={k}
                        className="relative"
                        style={{ aspectRatio: "1", background: PAPER }}
                      >
                        {v === 1 && <span className="life-fill" style={{ background: INK }} />}
                        {off && (
                          <>
                            <span className="life-ring" />
                            <span className="life-num text-[14px] sm:text-[24px]" style={{ color: v === 1 ? PAPER : INK }}>
                              {k}
                            </span>
                          </>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <div
                aria-hidden
                className="hidden self-center text-[26px] sm:block"
                style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
              >
                →
              </div>

              <div className="w-full max-w-[272px] sm:w-[min(300px,36vw)] sm:max-w-none">
                <div className="hidden sm:block">{label(p(C.next))}</div>
                <div
                  role="group"
                  aria-label={p(C.nextAria)}
                  data-grid="next"
                  data-n={n}
                  data-revealed={result ? 1 : 0}
                  style={gridStyle}
                >
                  {marked.map((v, i) => {
                    const r = Math.floor(i / n)
                    const c = i % n
                    const here = kbd && !result && cursor.r === r && cursor.c === c
                    return (
                      <button
                        key={i}
                        type="button"
                        tabIndex={-1}
                        data-i={i}
                        data-on={v}
                        data-cursor={here ? 1 : undefined}
                        aria-pressed={v === 1}
                        aria-label={fill(p(C.cellAria), { r: r + 1, c: c + 1 })}
                        disabled={!!result}
                        onMouseDown={keepFocus}
                        onClick={() => {
                          setKbd(false)
                          setCursor({ r, c })
                          toggle(i)
                        }}
                        className="life-cell relative"
                        style={{
                          aspectRatio: "1",
                          background: PAPER,
                          cursor: result ? "default" : "pointer",
                          outline: here ? `3px solid ${INK}` : "none",
                          outlineOffset: -5,
                          touchAction: "manipulation",
                        }}
                      >
                        {answerMark(i)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* one row on a phone; verdict, legend and button stacked on a wide screen */}
            <div className="flex min-h-[46px] items-center justify-center gap-[12px] text-center sm:min-h-[128px] sm:flex-col sm:gap-[8px]">
              {!result ? (
                <div className="flex items-center justify-center gap-[12px]">
                  {action("clear", clear, p(C.clear), false)}
                  {action("check", () => check(), p(C.check), true)}
                </div>
              ) : (
                <>
                  {verdict}
                  {!result.perfect &&
                    legend("hidden flex-wrap items-center justify-center gap-x-[20px] gap-y-[4px] text-[19px] leading-none sm:flex")}
                  {action(
                    "next",
                    advance,
                    <>
                      {lastRound ? t("game.results") : t("game.next")} <span aria-hidden>→</span>
                    </>,
                    true,
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="relative flex min-h-[560px] flex-col items-center justify-center gap-4 px-8 py-6 text-center">
            <div className="text-xs uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {t("game.final")}
            </div>
            <div
              data-final={score}
              className="text-[clamp(3rem,10vw,6rem)] leading-[0.9]"
              style={{ fontFamily: "var(--font-display)", color: INK }}
            >
              {score}
            </div>
            <div className="text-sm uppercase tracking-[0.3em]" style={{ color: "var(--text-muted)" }}>
              {isNewBest ? p(C.newBest) : `${p(C.best)} ${best}`}
            </div>
            <div className="leading-snug" style={{ color: "var(--text-muted)" }}>
              {fill(p(C.clean), { n: cleanCount, m: TOTAL_ROUNDS })}
              <br />
              {largest ? fill(p(C.largest), { n: largest }) : p(C.none)}
            </div>
            <button onClick={start} data-do="start" className="btn-primary">
              <span>{t("game.again")}</span>
              <span aria-hidden style={{ filter: "url(#ink-wobble)" }}>↻</span>
            </button>
            <a
              href={BIG_VERSION}
              target="_blank"
              rel="noreferrer"
              className="life-link max-w-md text-[15px] leading-snug sm:text-[19px]"
              style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
            >
              {p(C.big)} <span aria-hidden>↗</span>
            </a>
          </div>
        )}
      </div>
    </GameShell>
  )
}

const CSS = `
.life-fill{position:absolute;inset:13%;display:block;border-radius:1px}
.life-ring{position:absolute;inset:1px;display:block;border:2px solid var(--vermilion,#ee4a44)}
.life-num{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-display);line-height:1}
.life-cell{border:0;padding:0;margin:0;-webkit-tap-highlight-color:transparent}
@media (hover:hover){.life-cell:not(:disabled):hover{background:color-mix(in srgb,var(--surface-dark) 88%,var(--ink) 12%)!important}}
.life-link{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px;text-decoration-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.life-link:hover,.life-link:focus-visible{color:var(--ink)!important;text-decoration-color:var(--ink)}
.life-act{transition:opacity .15s}
@media (hover:hover){.life-act:hover{opacity:.82}}
.life-act:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.life-pop{animation:life-pop .12s ease-out}
.life-rise{animation:life-rise .2s ease-out}
@keyframes life-pop{from{transform:scale(.6);opacity:.4}to{transform:none;opacity:1}}
@keyframes life-rise{from{transform:translateY(-6px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.life-pop,.life-rise{animation:none}}
`
