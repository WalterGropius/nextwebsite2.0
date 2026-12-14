// The trainer's table of contents: which drills exist, what each trains,
// and the order they are listed in. The hub, the drill-to-drill links in
// GameShell and the search palette all read from here; the cards' titles
// and one-line descriptions stay in LAB_LINKS (app/more/labs.ts), where
// /more lists them too.

import type { Localized } from "@/lib/i18n/localize"
import { LAB_LINKS } from "../more/labs"

export type GroupId = "eye" | "hand" | "ear" | "head"

// What each drill trains. A lab under /games that isn't listed here still
// shows up on the hub, in a last unnamed group.
export const GROUPS: Array<{ id: GroupId; title: Localized; note: Localized; hrefs: string[] }> = [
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
      "/games/divide",
      "/games/parallel",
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
    hrefs: ["/games/angles", "/games/enso", "/games/line"],
  },
  {
    id: "ear",
    title: { en: "ear", cs: "ucho", fr: "oreille" },
    note: { en: "pitch and time", cs: "výška a čas", fr: "hauteur et temps" },
    hrefs: ["/games/pitch", "/games/interval", "/games/tune", "/games/pulse"],
  },
  {
    id: "head",
    title: { en: "head", cs: "hlava", fr: "tête" },
    note: {
      en: "reading, recall, and seeing ahead",
      cs: "čtení, paměť a pohled dopředu",
      fr: "lecture, mémoire et anticipation",
    },
    hrefs: ["/games/glance", "/games/kviz", "/games/life", "/games/rotate", "/games/knight", "/games/tick"],
  },
]

// Where each drill keeps its best score in localStorage, and what to call
// each one when a drill has more than one mode.
export const BEST: Record<string, Array<{ key: string; label?: Localized }>> = {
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
  "/games/divide": [{ key: "divide.best" }],
  "/games/parallel": [{ key: "parallel.best" }],
  "/games/angles": [{ key: "angles.best" }],
  "/games/balance": [{ key: "balance.best" }],
  "/games/enso": [{ key: "enso.best" }],
  "/games/line": [{ key: "line.best" }],
  "/games/pitch": [{ key: "pitch.best" }],
  "/games/interval": [{ key: "interval.best" }],
  "/games/tune": [{ key: "tune.best" }],
  "/games/pulse": [{ key: "pulse.best" }],
  "/games/life": [{ key: "life.best" }],
  "/games/rotate": [{ key: "rotate.best" }],
  "/games/knight": [{ key: "knight.best" }],
  "/games/tick": [{ key: "tick.best" }],
}

// Drills that write their finished runs to the trainer log (logRun in
// src/lib/trainer.ts). Only these can be stamped on the card or dealt in
// today's three; glance and kviz keep their own kind of progress.
const UNLOGGED = new Set(["/games/glance", "/games/kviz"])

/** Shown with a "new" tag on the hub. */
export const NEW = new Set([
  "/games/divide",
  "/games/parallel",
  "/games/line",
  "/games/interval",
  "/games/tune",
  "/games/life",
  "/games/rotate",
  "/games/knight",
  "/games/tick",
])

export type Drill = {
  href: string
  slug: string
  title: string
  sub: Localized
  group: GroupId | "rest"
}

const LABS = LAB_LINKS.filter((l) => l.href.startsWith("/games/"))
const BY_HREF = new Map(LABS.map((l) => [l.href, l]))
const GROUPED = new Set(GROUPS.flatMap((g) => g.hrefs))

const slugOf = (href: string) => href.replace(/^\/games\//, "")

/** Every drill that has a card, in hub order. */
export const DRILLS: Drill[] = [
  ...GROUPS.flatMap((g) =>
    g.hrefs.flatMap((href) => {
      const lab = BY_HREF.get(href)
      return lab ? [{ href, slug: slugOf(href), title: lab.title, sub: lab.sub, group: g.id }] : []
    }),
  ),
  ...LABS.filter((l) => !GROUPED.has(l.href)).map((l) => ({
    href: l.href,
    slug: slugOf(l.href),
    title: l.title,
    sub: l.sub,
    group: "rest" as const,
  })),
]

/** The drills that log their runs: the ones the stamp card is made of. */
export const LOGGED: Drill[] = DRILLS.filter((d) => !UNLOGGED.has(d.href))

/** The drills on either side of this one, wrapping at the ends. */
export function neighbours(href: string): { prev: Drill; next: Drill } | null {
  const i = DRILLS.findIndex((d) => d.href === href)
  if (i < 0 || DRILLS.length < 2) return null
  return {
    prev: DRILLS[(i - 1 + DRILLS.length) % DRILLS.length],
    next: DRILLS[(i + 1) % DRILLS.length],
  }
}

// Three drills for today: one for the eye, one for the hand or the ear,
// one for the head. The pick depends only on the calendar day, so it is
// the same three all day and a different three tomorrow.
export function dailySet(dayIndex: number): Drill[] {
  const of = (ids: Array<Drill["group"]>) => LOGGED.filter((d) => ids.includes(d.group))
  const pools = [of(["eye"]), of(["hand", "ear"]), of(["head"])]
  // Each pool is walked in order, so every drill comes up before any
  // repeats; the offsets keep the three from starting on their first card.
  return pools.flatMap((pool, i) => (pool.length ? [pool[(dayIndex + i * 2) % pool.length]] : []))
}
