"use client"

// /games — the trainer's front door: every drill on one page, grouped by
// what it trains (eye, hand, ear, head), each with a small ink glyph and
// the best score this browser has saved for it.

import { useEffect, useState, type ReactNode } from "react"
import Link from "next/link"
import { GameShell } from "@/components/game-shell"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"
import { LAB_LINKS } from "../more/data"

const C = {
  title: { en: "eye trainer", cs: "trénink oka", fr: "entraîne ton œil" },
  blurb: {
    en: "Small drills for the eye, and now the ear and the hand: proportion, colour, memory, scale, pitch, pulse. Each isolates one judgement, scores it at once, and gets harder as you get better. Started in Unreal, rewritten in pygame, now living here.",
    cs: "Malé drily pro oko, a teď i pro ucho a ruku: proporce, barva, paměť, měřítko, výška tónu, rytmus. Každý izoluje jeden úsudek, hned ho oboduje a přitvrzuje, jak se zlepšuješ. Začalo to v Unrealu, pak v pygame, teď to žije tady.",
    fr: "De petits exercices pour l'œil, et maintenant l'oreille et la main : proportion, couleur, mémoire, échelle, hauteur, tempo. Chacun isole un jugement, le note aussitôt et se durcit à mesure que tu progresses. Né dans Unreal, réécrit en pygame, il vit maintenant ici.",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  unplayed: { en: "not played yet", cs: "zatím nehráno", fr: "pas encore joué" },
  play: { en: "play", cs: "hrát", fr: "jouer" },
  fresh: { en: "new", cs: "nové", fr: "nouveau" },
  // Counts the drills that keep a score, not every card on the page.
  played: { en: "scores saved: {n} of {m}", cs: "uložená skóre: {n} z {m}", fr: "scores enregistrés : {n} sur {m}" },
} satisfies Record<string, Localized>

// Where each lab keeps its best score, and what to call each one.
const BEST: Record<string, Array<{ key: string; label?: Localized }>> = {
  "/games/proportion": [
    { key: "proportion.best.calm", label: { en: "calm", cs: "v klidu", fr: "tranquille" } },
    { key: "proportion.best.speed", label: { en: "speed", cs: "na čas", fr: "chrono" } },
  ],
  "/games/shade": [
    { key: "shade.best.tone", label: { en: "tone", cs: "tón", fr: "ton" } },
    { key: "shade.best.hue", label: { en: "hue", cs: "odstín", fr: "teinte" } },
    { key: "shade.best.saturation", label: { en: "saturation", cs: "sytost", fr: "saturation" } },
  ],
  "/games/complement": [{ key: "complement.best" }],
  "/games/hueshift": [{ key: "hueshift.best" }],
  "/games/mix": [
    { key: "mix.best.light", label: { en: "light", cs: "světlo", fr: "lumière" } },
    { key: "mix.best.paint", label: { en: "paint", cs: "barva", fr: "peinture" } },
  ],
  "/games/angles": [{ key: "angles.best" }],
  "/games/balance": [{ key: "balance.best" }],
  "/games/enso": [{ key: "enso.best" }],
  "/games/pitch": [{ key: "pitch.best" }],
  "/games/pulse": [{ key: "pulse.best" }],
}

// What each drill trains. A lab that isn't listed here still shows up,
// in a last unnamed group, so adding one to LAB_LINKS is enough.
const GROUPS: Array<{ id: string; title: Localized; note: Localized; hrefs: string[] }> = [
  {
    id: "eye",
    title: { en: "eye", cs: "oko", fr: "œil" },
    note: {
      en: "proportion, colour, weight, scale",
      cs: "proporce, barva, váha, měřítko",
      fr: "proportion, couleur, poids, échelle",
    },
    hrefs: [
      "/games/proportion",
      "/games/shade",
      "/games/complement",
      "/games/hueshift",
      "/games/mix",
      "/games/balance",
      "/games/scale-vr",
    ],
  },
  {
    id: "hand",
    title: { en: "hand", cs: "ruka", fr: "main" },
    note: { en: "what the eye saw, drawn", cs: "co oko vidělo, nakreslené", fr: "ce que l'œil a vu, dessiné" },
    hrefs: ["/games/angles", "/games/enso"],
  },
  {
    id: "ear",
    title: { en: "ear", cs: "ucho", fr: "oreille" },
    note: { en: "pitch and time", cs: "výška a čas", fr: "hauteur et temps" },
    hrefs: ["/games/pitch", "/games/pulse"],
  },
  {
    id: "head",
    title: { en: "head", cs: "hlava", fr: "tête" },
    note: { en: "reading and recall", cs: "čtení a paměť", fr: "lecture et mémoire" },
    hrefs: ["/games/glance", "/games/kviz"],
  },
]

const NEW = new Set(["/games/balance", "/games/enso", "/games/pitch", "/games/pulse"])

// One small ink drawing per drill. 48-unit box, stroke only, wobbled by
// the same SVG filter the rest of the site's line work uses.
const GLYPHS: Record<string, ReactNode> = {
  "/games/proportion": (
    <>
      <rect x="7" y="13" width="34" height="22" />
      <path d="M18.5 13v22" />
    </>
  ),
  "/games/shade": (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={3.5 + i * 8.5}
          y="18"
          width="7"
          height="12"
          fill="currentColor"
          fillOpacity={[0.12, 0.3, 0.5, 0.3, 0.75][i]}
        />
      ))}
    </>
  ),
  "/games/complement": (
    <>
      <circle cx="24" cy="24" r="15" />
      <path d="M13.4 13.4 34.6 34.6" strokeDasharray="2.5 3" />
      <circle cx="13.4" cy="13.4" r="3" fill="currentColor" />
      <circle cx="34.6" cy="34.6" r="3" />
    </>
  ),
  "/games/hueshift": (
    <>
      <rect x="7" y="19" width="17" height="17" fill="currentColor" fillOpacity="0.2" />
      <rect x="24" y="19" width="17" height="17" fill="currentColor" fillOpacity="0.45" />
      <path d="M18 12c4-4 10-4 14 0" />
      <path d="M32 12l-.4-4.2M32 12l-4.2.4" />
    </>
  ),
  "/games/mix": (
    <>
      <path d="M7 14h34M7 24h34M7 34h34" />
      <circle cx="17" cy="14" r="3.2" fill="var(--surface-dark)" />
      <circle cx="31" cy="24" r="3.2" fill="var(--surface-dark)" />
      <circle cx="22" cy="34" r="3.2" fill="var(--surface-dark)" />
    </>
  ),
  "/games/balance": (
    <>
      <path d="M6 28h36" />
      <path d="M24 28l-6 11h12z" />
      <circle cx="13" cy="20" r="7" fill="currentColor" fillOpacity="0.5" />
      <rect x="33" y="20" width="7" height="7" fill="currentColor" fillOpacity="0.5" />
    </>
  ),
  "/games/scale-vr": (
    <>
      <path d="M4 40h40" />
      <rect x="24" y="14" width="13" height="26" />
      <path d="M13 14v26M10 17.5l3-3.5 3 3.5M10 36.5l3 3.5 3-3.5" />
    </>
  ),
  "/games/angles": (
    <>
      <path d="M9 34 15 11l19-3 6 19-13 13z" />
      {[
        [9, 34],
        [15, 11],
        [34, 8],
        [40, 27],
        [27, 40],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" fill="currentColor" />
      ))}
    </>
  ),
  "/games/enso": <path d="M35 11.5a16 16 0 1 0 5.5 9" strokeWidth="3.4" strokeLinecap="round" />,
  "/games/pitch": (
    <>
      <path d="M5 32h38M5 24h38M5 16h38" strokeOpacity="0.35" />
      <ellipse cx="15" cy="30" rx="4.2" ry="3.2" fill="currentColor" transform="rotate(-18 15 30)" />
      <path d="M19 29V12" />
      <ellipse cx="31" cy="22" rx="4.2" ry="3.2" fill="currentColor" transform="rotate(-18 31 22)" />
      <path d="M35 21V5" />
    </>
  ),
  "/games/pulse": (
    <>
      <path d="M8 14v20M16 14v20M24 14v20" strokeWidth="2.4" />
      <path d="M32 14v20M40 14v20" strokeDasharray="2 3.5" strokeOpacity="0.6" />
    </>
  ),
  "/games/glance": (
    <>
      <path d="M5 24c5-8 12-12 19-12s14 4 19 12c-5 8-12 12-19 12S10 32 5 24z" />
      <circle cx="24" cy="24" r="5.5" fill="currentColor" fillOpacity="0.5" />
    </>
  ),
  "/games/kviz": (
    <>
      <path d="M17 17c0-4.5 3-7.5 7.5-7.5S32 12.5 31 17c-1 4.5-6.5 4.5-6.5 11" />
      <circle cx="24.5" cy="36" r="1.7" fill="currentColor" />
    </>
  ),
}

function Glyph({ href }: { href: string }) {
  const art = GLYPHS[href]
  if (!art) return null
  return (
    <svg
      aria-hidden
      viewBox="0 0 48 48"
      className="size-11 shrink-0 transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-110 motion-reduce:transform-none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ color: "var(--ink)", filter: "url(#ink-wobble)" }}
    >
      {art}
    </svg>
  )
}

const LABS = LAB_LINKS.filter((l) => l.href.startsWith("/games/"))
const BY_HREF = new Map(LABS.map((l) => [l.href, l]))
const GROUPED = new Set(GROUPS.flatMap((g) => g.hrefs))
const SECTIONS = [
  ...GROUPS.map((g) => ({ ...g, labs: g.hrefs.flatMap((h) => BY_HREF.get(h) ?? []) })),
  { id: "rest", title: "", note: "", hrefs: [], labs: LABS.filter((l) => !GROUPED.has(l.href)) },
].filter((s) => s.labs.length > 0)

const TRACKED = Object.keys(BEST).filter((href) => BY_HREF.has(href))

export default function GamesPage() {
  const { lang } = useI18n()
  const [scores, setScores] = useState<Record<string, number>>({})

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
      /* storage blocked: every lab just reads as unplayed */
    }
    setScores(found)
  }, [])

  const playedCount = TRACKED.filter((href) => BEST[href].some((b) => scores[b.key] !== undefined)).length

  return (
    <GameShell title={pick(C.title, lang)} blurb={pick(C.blurb, lang)}>
      {playedCount > 0 && (
        <p
          className="-mt-2 mb-8 uppercase"
          style={{ fontFamily: "var(--font-display)", fontSize: 14, letterSpacing: "0.14em", color: "var(--text-muted)" }}
        >
          {pick(C.played, lang)
            .replace("{n}", String(playedCount))
            .replace("{m}", String(TRACKED.length))}
        </p>
      )}

      <div className="flex flex-col gap-12">
        {SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={section.title ? `group-${section.id}` : undefined}>
            {section.title && (
              <header className="mb-4 flex items-baseline gap-4" style={{ fontFamily: "var(--font-display)" }}>
                <h2 id={`group-${section.id}`} className="text-3xl leading-none sm:text-4xl" style={{ color: "var(--ink)" }}>
                  {pick(section.title, lang)}
                </h2>
                <span className="text-sm sm:text-base" style={{ color: "var(--text-muted)" }}>
                  {pick(section.note, lang)}
                </span>
              </header>
            )}
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.labs.map((lab) => {
                const bests = (BEST[lab.href] ?? []).filter((b) => scores[b.key] !== undefined)
                const tracked = lab.href in BEST
                return (
                  <li key={lab.href}>
                    <Link
                      href={lab.href}
                      className="group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)]"
                      style={{ border: "1.5px solid var(--ink)", fontFamily: "var(--font-display)" }}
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
                                border: "1px solid var(--ink)",
                                color: "var(--ink)",
                              }}
                            >
                              {pick(C.fresh, lang)}
                            </span>
                          )}
                        </h3>
                        <Glyph href={lab.href} />
                      </div>
                      <p className="flex-1 text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
                        {pick(lab.sub, lang)}
                      </p>
                      <div
                        className="flex flex-wrap items-baseline gap-x-3 gap-y-1 uppercase"
                        style={{ fontSize: 14, letterSpacing: "0.14em", color: "var(--text-muted)" }}
                      >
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
