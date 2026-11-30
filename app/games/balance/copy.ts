import type { Localized } from "@/lib/i18n/localize"

// Everything /games/balance says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "balance", cs: "rovnováha", fr: "équilibre" },
  blurb: {
    en: "A composition has weight: a Bauhaus idea, here as a drill. One shape is loose. Drag it to where the whole sheet balances on its centre.",
    cs: "Kompozice má váhu: myšlenka z Bauhausu, tady jako cvičení. Jeden tvar je volný. Přetáhni ho tam, kde se celý list vyváží na svém středu.",
    fr: "Une composition a un poids : une idée du Bauhaus, ici en exercice. Une forme est libre. Fais-la glisser là où toute la feuille s'équilibre sur son centre.",
  },
  intro: {
    en: "every shape weighs what it covers: bigger is heavier. drag the outlined one to where the sheet would balance on its centre, then set it. the centre isn't marked. eight rounds, about fifteen seconds each.",
    cs: "každý tvar váží tolik, kolik zabírá: větší je těžší. přetáhni ten orámovaný tam, kde by se list vyvážil na svém středu, a polož ho. střed není vyznačený. osm kol, v každém asi patnáct vteřin.",
    fr: "chaque forme pèse ce qu'elle couvre : plus grande, plus lourde. fais glisser celle qui est entourée là où la feuille tiendrait en équilibre sur son centre, puis pose-la. le centre n'est pas marqué. huit tours, environ quinze secondes chacun.",
  },
  // shown where there is a keyboard
  keys: {
    en: "arrow keys nudge it, shift for bigger steps, enter sets",
    cs: "šipky posouvají, se shiftem po větších krocích, enter pokládá",
    fr: "les flèches déplacent, maj pour de plus grands pas, entrée pose",
  },
  // shown on touch screens
  touch: {
    en: "you can drag from anywhere on the sheet, so your finger doesn't hide the shape",
    cs: "táhnout můžeš odkudkoli na listu, ať si tvar nezakryješ prstem",
    fr: "tu peux glisser depuis n'importe où sur la feuille, pour ne pas cacher la forme avec ton doigt",
  },
  hint: {
    en: "drag the outlined shape to where the sheet balances",
    cs: "přetáhni orámovaný tvar tam, kde se list vyváží",
    fr: "glisse la forme entourée là où la feuille s'équilibre",
  },
  // the non-breaking spaces keep "tone = weight" on one line
  toneNew: {
    en: "new: grey shapes weigh less. tone\u00a0=\u00a0weight.",
    cs: "nově: šedé tvary váží míň. tón\u00a0=\u00a0váha.",
    fr: "nouveau : les formes grises pèsent moins. ton\u00a0=\u00a0poids.",
  },
  tone: { en: "tone\u00a0=\u00a0weight", cs: "tón\u00a0=\u00a0váha", fr: "ton\u00a0=\u00a0poids" },
  set: { en: "set", cs: "položit", fr: "poser" },
  keysPlay: {
    en: "arrows nudge · enter sets",
    cs: "šipky posouvají · enter pokládá",
    fr: "flèches pour déplacer · entrée pour poser",
  },
  keysNext: { en: "enter for the next one", cs: "enter pro další", fr: "entrée pour la suivante" },
  keysResults: { en: "enter for the results", cs: "enter pro výsledky", fr: "entrée pour les résultats" },
  sheet: {
    en: "the sheet. the outlined shape is loose: drag it, or nudge it with the arrow keys.",
    cs: "list. orámovaný tvar je volný: přetáhni ho, nebo ho posuň šipkami.",
    fr: "la feuille. la forme entourée est libre : fais-la glisser ou déplace-la avec les flèches.",
  },
  // caption under the miss: "2.4%" / "from the centre"
  from: { en: "from the centre", cs: "od středu", fr: "du centre" },
  timeUp: { en: "time's up", cs: "čas vypršel", fr: "temps écoulé" },
  verdict0: { en: "dead centre", cs: "přesně na střed", fr: "en plein centre" },
  verdict1: { en: "balanced", cs: "vyvážené", fr: "équilibré" },
  verdict2: { en: "leaning", cs: "naklání se", fr: "ça penche" },
  verdict3: { en: "lopsided", cs: "nakřivo", fr: "de travers" },
  verdict4: { en: "tipped over", cs: "převážilo se to", fr: "ça bascule" },
  legendCentre: { en: "centre of the sheet", cs: "střed listu", fr: "centre de la feuille" },
  legendMass: { en: "centre of mass", cs: "těžiště", fr: "centre de gravité" },
  legendGhost: { en: "where it belonged", cs: "kam patřil", fr: "sa vraie place" },
  avgMiss: {
    en: "average miss, in % of the sheet",
    cs: "průměrná odchylka v % listu",
    fr: "écart moyen, en % de la feuille",
  },
  // {v} is one of the verdicts above, {mm} the same miss on a sheet 210 mm wide
  summary: {
    en: "{v}. on a sheet of a4 that's about {mm} mm off centre.",
    cs: "{v}. na listu a4 je to asi {mm} mm od středu.",
    fr: "{v}. sur une feuille a4, ça fait environ {mm} mm d'écart.",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
