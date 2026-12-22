import type { Localized } from "@/lib/i18n/localize"

// Everything /games/parallel says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "parallel", cs: "rovnoběžky", fr: "parallèles" },
  blurb: {
    en: "Two ink lines, almost parallel. Somewhere off the sheet they meet. Say on which side. The angle between them shrinks with every hit.",
    cs: "Dvě čáry tuší, skoro rovnoběžné. Někde mimo list se protnou. Řekni, na které straně. Úhel mezi nimi se s každým zásahem zmenšuje.",
    fr: "Deux traits d'encre, presque parallèles. Quelque part hors de la feuille, ils se croisent. Dis de quel côté. L'angle entre eux diminue à chaque réussite.",
  },
  intro: {
    en: "two lines that aren't quite parallel. follow them far enough and they meet: on which side? tap that side of the circle, or one of the two arrows on its rim. fourteen rounds, about six seconds each.",
    cs: "dvě čáry, které nejsou úplně rovnoběžné. kdyby pokračovaly dost daleko, protnou se: na které straně? ťukni na tu stranu kruhu, nebo na jednu ze dvou šipek na jeho okraji. čtrnáct kol, v každém asi šest vteřin.",
    fr: "deux traits pas tout à fait parallèles. prolongés assez loin, ils se croisent : de quel côté ? touche ce côté du cercle, ou l'une des deux flèches sur son bord. quatorze tours, environ six secondes chacun.",
  },
  // shown where there is a keyboard
  keys: {
    en: "arrow keys answer too: press the one that points to the meeting side",
    cs: "odpovídat jde i šipkami: zmáčkni tu, která míří na stranu průsečíku",
    fr: "les flèches du clavier répondent aussi : appuie sur celle qui pointe vers le côté du croisement",
  },
  ask: {
    en: "on which side do they meet?",
    cs: "na které straně se protnou?",
    fr: "de quel côté se croisent-ils ?",
  },
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  angle: { en: "angle", cs: "úhel", fr: "angle" },
  right: { en: "right", cs: "správně", fr: "juste" },
  wrong: { en: "other side", cs: "na druhé straně", fr: "de l'autre côté" },
  late: { en: "too slow", cs: "pozdě", fr: "trop lent" },
  // {k} is how many times the view is compressed along the lines so the
  // meeting point fits on the sheet
  squeezed: {
    en: "the same sheet, squeezed {k}× along the lines",
    cs: "tentýž list, stlačený {k}× podél čar",
    fr: "la même feuille, comprimée {k}× le long des traits",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  hits: { en: "{n} of {m} right", cs: "{n} z {m} správně", fr: "{n} sur {m} justes" },
  finest: {
    en: "finest angle you caught: {n}°",
    cs: "nejmenší poznaný úhel: {n}°",
    fr: "plus petit angle repéré : {n}°",
  },
  none: { en: "no hits this time", cs: "tentokrát žádný zásah", fr: "aucune réussite cette fois" },
  sheet: {
    en: "a round sheet with two almost parallel lines. tap the side on which they would meet.",
    cs: "kulatý list se dvěma skoro rovnoběžnými čarami. ťukni na stranu, na které by se protnuly.",
    fr: "une feuille ronde avec deux traits presque parallèles. touche le côté où ils se croiseraient.",
  },
  // {dir} is one of DIRS below
  meetDir: { en: "they meet {dir}", cs: "protnou se {dir}", fr: "ils se croisent {dir}" },
} satisfies Record<string, Localized>

// Eight compass sectors, clockwise from "right", for the labels of the two
// answer buttons (their place on the rim changes every round).
export const DIRS: Localized[] = [
  { en: "to the right", cs: "vpravo", fr: "à droite" },
  { en: "to the lower right", cs: "vpravo dole", fr: "en bas à droite" },
  { en: "below", cs: "dole", fr: "en bas" },
  { en: "to the lower left", cs: "vlevo dole", fr: "en bas à gauche" },
  { en: "to the left", cs: "vlevo", fr: "à gauche" },
  { en: "to the upper left", cs: "vlevo nahoře", fr: "en haut à gauche" },
  { en: "above", cs: "nahoře", fr: "en haut" },
  { en: "to the upper right", cs: "vpravo nahoře", fr: "en haut à droite" },
]

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
