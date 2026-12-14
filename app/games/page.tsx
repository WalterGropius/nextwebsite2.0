"use client"

// /games — the trainer's front door. Up top, the stamp card (one seal per
// drill finished in this browser, the streak, today's three). Below it,
// every drill grouped by what it trains (eye, hand, ear, head), each with
// a small ink glyph, the best score saved here and a line of recent runs.

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { GameShell } from "@/components/game-shell"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"
import { dayKey, readLog, streakOf, type Run } from "@/lib/trainer"
import { BEST, DRILLS, GROUPS, LOGGED, NEW, dailySet, type Drill } from "./registry"
import { Glyph } from "./glyphs"

const C = {
  title: { en: "eye trainer", cs: "trénink oka", fr: "entraîne ton œil" },
  blurb: {
    en: "Small drills for the eye, the hand, the ear and the head: proportion, colour, line, pitch, pulse, and thinking a few moves ahead. Each isolates one judgement, scores it at once, and gets harder as you get better. Started in Unreal, rewritten in pygame, now living here.",
    cs: "Malé drily pro oko, ruku, ucho a hlavu: proporce, barva, linka, výška tónu, rytmus a pár tahů dopředu. Každý izoluje jeden úsudek, hned ho oboduje a přitvrzuje, jak se zlepšuješ. Začalo to v Unrealu, pak v pygame, teď to žije tady.",
    fr: "De petits exercices pour l'œil, la main, l'oreille et la tête : proportion, couleur, trait, hauteur, tempo, et quelques coups d'avance. Chacun isole un jugement, le note aussitôt et se durcit à mesure que tu progresses. Né dans Unreal, réécrit en pygame, il vit maintenant ici.",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  unplayed: { en: "not played yet", cs: "zatím nehráno", fr: "pas encore joué" },
  play: { en: "play", cs: "hrát", fr: "jouer" },
  fresh: { en: "new", cs: "nové", fr: "nouveau" },
  card: { en: "the card", cs: "kartička", fr: "la carte" },
  stamped: { en: "{n} of {m} stamped", cs: "{n} z {m} orazítkováno", fr: "{n} sur {m} tamponnés" },
  runs: { en: "runs logged: {n}", cs: "zapsaných her: {n}", fr: "parties notées : {n}" },
  cardHint: {
    en: "Finish any drill and it stamps itself here. Everything stays in this browser.",
    cs: "Dohraj kterýkoli dril a orazítkuje se tady. Všechno zůstává v tomhle prohlížeči.",
    fr: "Termine un exercice et il se tamponne ici. Tout reste dans ce navigateur.",
  },
  cardFull: {
    en: "Every drill stamped. The card is full; the scores are not.",
    cs: "Všechny drily orazítkované. Kartička je plná; skóre ještě ne.",
    fr: "Tous les exercices tamponnés. La carte est pleine ; les scores, pas encore.",
  },
  today: { en: "today's three", cs: "dnešní trojice", fr: "les trois du jour" },
  todayNote: {
    en: "one for the eye, one for the hand or the ear, one for the head. a new set at midnight.",
    cs: "jeden pro oko, jeden pro ruku nebo ucho, jeden pro hlavu. o půlnoci nová sada.",
    fr: "un pour l'œil, un pour la main ou l'oreille, un pour la tête. nouvelle série à minuit.",
  },
  doneToday: { en: "done today", cs: "dnes hotovo", fr: "fait aujourd'hui" },
  allThree: {
    en: "all three done. see you tomorrow.",
    cs: "všechny tři hotové. zítra znovu.",
    fr: "les trois sont faits. à demain.",
  },
  random: { en: "deal me one", cs: "vylosuj mi jeden", fr: "tire-m'en un" },
  recent: { en: "recent runs", cs: "poslední hry", fr: "dernières parties" },
  notYet: { en: "not stamped yet", cs: "zatím bez razítka", fr: "pas encore tamponné" },
  isStamped: { en: "stamped", cs: "orazítkováno", fr: "tamponné" },
} satisfies Record<string, Localized>

// "3 days running", with the Czech and French plurals done properly.
function streakText(n: number, lang: string): string {
  if (lang === "cs") return `${n} ${n === 1 ? "den" : n < 5 ? "dny" : "dní"} v řadě`
  if (lang === "fr") return `${n} ${n === 1 ? "jour" : "jours"} de suite`
  return `${n} ${n === 1 ? "day" : "days"} running`
}

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))

// A steady small tilt per drill, so the stamps look hand-pressed.
function tiltOf(slug: string): number {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 997
  return (h % 17) - 8
}

const SECTIONS = [
  ...GROUPS.map((g) => ({ id: g.id as string, title: g.title, note: g.note, drills: DRILLS.filter((d) => d.group === g.id) })),
  { id: "rest", title: "" as Localized, note: "" as Localized, drills: DRILLS.filter((d) => d.group === "rest") },
].filter((s) => s.drills.length > 0)

// The last few scores of one drill as a line. Runs from different modes
// of the same drill aren't on one scale, so only the latest mode is drawn.
function Spark({ scores, label }: { scores: number[]; label: string }) {
  if (scores.length < 2) return null
  const W = 64
  const H = 18
  const lo = Math.min(...scores)
  const hi = Math.max(...scores)
  const span = hi - lo || 1
  const pts = scores.map((v, i) => {
    const x = 2 + (i * (W - 4)) / (scores.length - 1)
    const y = H - 3 - ((v - lo) / span) * (H - 6)
    return [x, y] as const
  })
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg role="img" aria-label={`${label}: ${scores.join(", ")}`} viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="shrink-0">
      <polyline
        points={pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ")}
        fill="none"
        stroke="var(--ink)"
        strokeOpacity="0.55"
        strokeWidth="1.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={lx} cy={ly} r="2.2" fill="var(--vermilion)" />
    </svg>
  )
}

function Stamp({ drill, on, lang }: { drill: Drill; on: boolean; lang: string }) {
  return (
    <Link
      href={drill.href}
      title={drill.title}
      aria-label={`${drill.title}: ${pick(on ? C.isStamped : C.notYet, lang)}`}
      className="flex items-center justify-center transition-transform hover:scale-110 motion-reduce:transform-none"
      // Sized in rems: the site's root font grows with the viewport.
      style={{ width: "2.2rem", height: "2.2rem", minWidth: 44, minHeight: 44 }}
    >
      <span
        className="flex items-center justify-center"
        style={{
          width: "max(38px, 1.9rem)",
          height: "max(38px, 1.9rem)",
          borderRadius: "50%",
          border: on ? "2px solid var(--vermilion)" : "1.5px dashed color-mix(in srgb, var(--ink) 30%, transparent)",
          transform: on ? `rotate(${tiltOf(drill.slug)}deg)` : undefined,
          filter: on ? "url(#ink-wobble)" : undefined,
        }}
      >
        <Glyph
          href={drill.href}
          strokeWidth={on ? 2.2 : 1.7}
          style={{ width: "62%", height: "62%", color: on ? "var(--vermilion)" : "var(--ink)", opacity: on ? 1 : 0.28, filter: "none" }}
        />
      </span>
    </Link>
  )
}

export default function GamesPage() {
  const { lang } = useI18n()
  const router = useRouter()
  const [scores, setScores] = useState<Record<string, number>>({})
  // null until the browser has been asked: the server can't know the
  // visitor's log or which day it is where they are.
  const [log, setLog] = useState<Run[] | null>(null)
  const [now, setNow] = useState(0)

  useEffect(() => {
    const found: Record<string, number> = {}
    try {
      for (const list of Object.values(BEST)) {
        for (const { key } of list) {
          const v = Number(window.localStorage.getItem(key))
          if (Number.isFinite(v) && v > 0) found[key] = v
        }
      }
    } catch {
      /* storage blocked: every drill just reads as unplayed */
    }
    setScores(found)
    setLog(readLog())
    setNow(Date.now())
  }, [])

  const stats = useMemo(() => {
    const runs = log ?? []
    const today = now ? dayKey(now) : ""
    const bySlug = new Map<string, Run[]>()
    for (const r of runs) {
      const list = bySlug.get(r.s)
      if (list) list.push(r)
      else bySlug.set(r.s, [r])
    }
    const stamped = new Set(
      LOGGED.filter((d) => bySlug.has(d.slug) || (BEST[d.href] ?? []).some((b) => scores[b.key] !== undefined)).map(
        (d) => d.href,
      ),
    )
    const doneToday = new Set(runs.filter((r) => dayKey(r.t) === today).map((r) => r.s))
    const recent = (slug: string): number[] => {
      const list = bySlug.get(slug)
      if (!list) return []
      const mode = list[list.length - 1].m
      return list
        .filter((r) => r.m === mode)
        .slice(-12)
        .map((r) => r.v)
    }
    return { stamped, doneToday, recent, streak: now ? streakOf(runs, now) : 0, total: runs.length }
  }, [log, scores, now])

  // Days since the epoch at the visitor's own midnight.
  const three = useMemo(() => {
    if (!now) return []
    const d = new Date(now)
    return dailySet(Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000))
  }, [now])
  const threeDone = three.length > 0 && three.every((d) => stats.doneToday.has(d.slug))

  const dealOne = () => {
    // Prefer a drill that has no stamp yet; once the card is full, any.
    const fresh = LOGGED.filter((d) => !stats.stamped.has(d.href))
    const pool = fresh.length ? fresh : DRILLS
    router.push(pool[Math.floor(Math.random() * pool.length)].href)
  }

  const display = { fontFamily: "var(--font-display)" } as const
  const small = { fontSize: 14, letterSpacing: "0.14em", color: "var(--text-muted)" } as const

  return (
    <GameShell title={pick(C.title, lang)} blurb={pick(C.blurb, lang)}>
      <div className="mb-14 grid gap-5 lg:grid-cols-[1.25fr_1fr]" style={display}>
        {/* The stamp card */}
        <section aria-labelledby="card-title" className="relative p-5" style={{ border: "1.5px solid var(--ink)" }}>
          <header className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 id="card-title" className="text-2xl leading-none" style={{ color: "var(--ink)" }}>
              {pick(C.card, lang)}
            </h2>
            <p className="uppercase" style={small}>
              {fill(pick(C.stamped, lang), { n: stats.stamped.size, m: LOGGED.length })}
            </p>
          </header>
          <div className="-mx-1 flex flex-wrap">
            {LOGGED.map((d) => (
              <Stamp key={d.href} drill={d} on={stats.stamped.has(d.href)} lang={lang} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">
            {stats.streak > 0 && (
              <p className="text-lg leading-tight" style={{ color: "var(--vermilion)" }}>
                {streakText(stats.streak, lang)}
              </p>
            )}
            {stats.total > 0 && (
              <p className="uppercase" style={small}>
                {fill(pick(C.runs, lang), { n: stats.total })}
              </p>
            )}
            {log !== null && stats.stamped.size === 0 && (
              <p className="text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
                {pick(C.cardHint, lang)}
              </p>
            )}
            {stats.stamped.size === LOGGED.length && LOGGED.length > 0 && (
              <p className="text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
                {pick(C.cardFull, lang)}
              </p>
            )}
          </div>
        </section>

        {/* Today's three */}
        <section aria-labelledby="today-title" className="flex flex-col p-5" style={{ border: "1.5px solid var(--ink)" }}>
          <header className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="today-title" className="text-2xl leading-none" style={{ color: "var(--ink)" }}>
              {pick(C.today, lang)}
            </h2>
            <button
              type="button"
              onClick={dealOne}
              className="ink-underline-hover whitespace-nowrap uppercase"
              style={{ ...small, color: "var(--ink)", minHeight: 44, marginBlock: -12 }}
            >
              {pick(C.random, lang)} <span aria-hidden>→</span>
            </button>
          </header>
          <p className="mb-3 text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
            {threeDone ? pick(C.allThree, lang) : pick(C.todayNote, lang)}
          </p>
          {/* Fixed height, so the page doesn't jump when the set arrives. */}
          <ul className="flex flex-1 flex-col justify-end" style={{ minHeight: "max(156px, 5.4rem)" }}>
            {three.map((d) => {
              const done = stats.doneToday.has(d.slug)
              return (
                <li key={d.href}>
                  <Link
                    href={d.href}
                    className="group flex items-center gap-3 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]"
                    style={{ minHeight: "max(52px, 1.8rem)", paddingInline: 6, marginInline: -6 }}
                  >
                    <Glyph
                      href={d.href}
                      style={{ width: "max(34px, 1.3rem)", height: "max(34px, 1.3rem)", flexShrink: 0, color: done ? "var(--vermilion)" : "var(--ink)" }}
                    />
                    <span className="flex-1 text-xl leading-none" style={{ color: "var(--ink)" }}>
                      {d.title}
                    </span>
                    <span className="uppercase" style={{ ...small, color: done ? "var(--vermilion)" : "var(--ink)" }}>
                      {done ? (
                        pick(C.doneToday, lang)
                      ) : (
                        <>
                          {pick(C.play, lang)}{" "}
                          <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">
                            →
                          </span>
                        </>
                      )}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-12">
        {SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={section.title ? `group-${section.id}` : undefined}>
            {section.title && (
              <header className="mb-4 flex items-baseline gap-4" style={display}>
                <h2 id={`group-${section.id}`} className="text-3xl leading-none sm:text-4xl" style={{ color: "var(--ink)" }}>
                  {pick(section.title, lang)}
                </h2>
                <span className="text-sm sm:text-base" style={{ color: "var(--text-muted)" }}>
                  {pick(section.note, lang)}
                </span>
              </header>
            )}
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.drills.map((lab) => {
                const bests = (BEST[lab.href] ?? []).filter((b) => scores[b.key] !== undefined)
                const tracked = lab.href in BEST
                return (
                  <li key={lab.href}>
                    <Link
                      href={lab.href}
                      className="group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]"
                      style={{ border: "1.5px solid var(--ink)", ...display }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-2xl leading-none" style={{ color: "var(--ink)" }}>
                          <span className="whitespace-nowrap">{lab.title}</span>
                          {NEW.has(lab.href) && (
                            <span
                              className="ml-2 align-middle uppercase"
                              style={{
                                fontSize: 11,
                                letterSpacing: "0.16em",
                                padding: "2px 6px",
                                border: "1px solid var(--vermilion)",
                                color: "var(--vermilion)",
                              }}
                            >
                              {pick(C.fresh, lang)}
                            </span>
                          )}
                        </h3>
                        <Glyph
                          href={lab.href}
                          className="size-11 shrink-0 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 motion-reduce:transform-none"
                        />
                      </div>
                      <p className="flex-1 text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
                        {pick(lab.sub, lang)}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 uppercase" style={small}>
                        {bests.length > 0 ? (
                          <>
                            <span>{pick(C.best, lang)}</span>
                            {bests.map((b) => (
                              <span key={b.key}>
                                {b.label && `${pick(b.label, lang)} `}
                                <strong style={{ color: "var(--ink)" }}>{Math.round(scores[b.key] * 10) / 10}</strong>
                              </span>
                            ))}
                          </>
                        ) : (
                          tracked && <span>{pick(C.unplayed, lang)}</span>
                        )}
                        <Spark scores={stats.recent(lab.slug)} label={pick(C.recent, lang)} />
                        <span className="ml-auto" style={{ color: "var(--ink)" }}>
                          {pick(C.play, lang)}{" "}
                          <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">
                            →
                          </span>
                        </span>
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </GameShell>
  )
}
