import type { Localized } from "@/lib/i18n/localize"

// Everything /games/line says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "line", cs: "čára", fr: "trait" },
  blurb: {
    en: "Two dots and one stroke between them. No ruler and no second try: the straight line is the oldest exercise in the book.",
    cs: "Dvě tečky a jeden tah mezi nimi. Bez pravítka a bez opravy: rovná čára je nejstarší cvičení ze všech.",
    fr: "Deux points et un seul trait entre les deux. Sans règle et sans deuxième essai : la ligne droite est le plus vieil exercice qui soit.",
  },
  intro: {
    en: "start on the full dot and draw one straight stroke to the ring. you are scored on how straight it is, on how well both ends land, and a little on an even pace. eight strokes: they get longer and steeper, then the ring disappears the moment you start, and at the end the ink fades behind the brush. mouse, finger or pen.",
    cs: "začni na plné tečce a jedním rovným tahem dojeď do kroužku. hodnotí se, jak je čára rovná, jak přesně sedí oba konce, a trochu i rovnoměrné tempo. osm tahů: prodlužují se a jsou strmější, pak kroužek zmizí ve chvíli, kdy začneš, a nakonec tuš za štětcem bledne. myší, prstem nebo perem.",
    fr: "pars du point plein et trace un seul trait droit jusqu'à l'anneau. on note la rectitude, la justesse des deux extrémités et, un peu, la régularité du geste. huit traits : ils s'allongent et se redressent, puis l'anneau disparaît dès que tu commences, et à la fin l'encre s'efface derrière le pinceau. souris, doigt ou stylet.",
  },
  keysStart: { en: "enter to start", cs: "enter spustí", fr: "entrée pour lancer" },
  keysNext: { en: "enter for the next one", cs: "enter pro další", fr: "entrée pour le suivant" },
  keysAgain: { en: "enter to play again", cs: "enter hraje znovu", fr: "entrée pour rejouer" },

  // the sheet
  sheet: {
    en: "drawing sheet. draw one straight stroke from the full dot to the ring",
    cs: "kreslicí list. nakresli jeden rovný tah od plné tečky do kroužku",
    fr: "feuille à dessin. trace un seul trait droit du point plein à l'anneau",
  },
  count: { en: "{n} / {m}", cs: "{n} / {m}", fr: "{n} / {m}" },
  hideTag: { en: "ring hides", cs: "kroužek zmizí", fr: "l'anneau disparaît" },
  fadeTag: { en: "fading ink", cs: "blednoucí tuš", fr: "encre qui s'efface" },
  ideal: { en: "the straight line", cs: "přímka", fr: "la ligne droite" },

  // the panel while a stroke is due
  hint: {
    en: "from the dot to the ring, in one stroke",
    cs: "od tečky do kroužku, jedním tahem",
    fr: "du point à l'anneau, d'un seul trait",
  },
  hideHint: {
    en: "look where the ring is. it goes when you start",
    cs: "zapamatuj si, kde je kroužek. zmizí, jakmile začneš",
    fr: "repère bien l'anneau. il disparaît dès que tu commences",
  },
  fadeHint: {
    en: "the ink fades behind the brush. keep the line in your arm",
    cs: "tuš za štětcem bledne. čáru si drž v ruce",
    fr: "l'encre s'efface derrière le pinceau. garde le trait dans le bras",
  },
  bothHint: {
    en: "the ring goes and the ink fades. all from memory",
    cs: "kroužek zmizí a tuš bledne. všechno po paměti",
    fr: "l'anneau disparaît et l'encre s'efface. tout de mémoire",
  },
  rule: { en: "one stroke. no going back", cs: "jeden tah. bez vracení", fr: "un seul trait. sans revenir en arrière" },
  startHere: { en: "start on the full dot", cs: "začni na plné tečce", fr: "pars du point plein" },

  // the reveal
  straight: { en: "straight", cs: "rovnost", fr: "rectitude" },
  ends: { en: "ends", cs: "konce", fr: "extrémités" },
  pace: { en: "pace", cs: "tempo", fr: "allure" },
  pct: { en: "{n}%", cs: "{n} %", fr: "{n} %" },
  wobble: {
    en: "off its own line by {n} of its length",
    cs: "od vlastní přímky o {n} délky",
    fr: "écart à sa propre droite : {n} de sa longueur",
  },
  missed: {
    en: "ended {n} of the length from the ring",
    cs: "konec {n} délky od kroužku",
    fr: "fin à {n} de la longueur de l'anneau",
  },
  notLine: { en: "that's not a line", cs: "to není čára", fr: "ce n'est pas un trait" },
  bent: { en: "that's a curve, not a line", cs: "to je oblouk, ne čára", fr: "c'est une courbe, pas un trait" },
  short: { en: "too short to call a line", cs: "na čáru moc krátké", fr: "trop court pour un trait" },
  backwards: { en: "that went the wrong way", cs: "to šlo na opačnou stranu", fr: "c'est parti du mauvais côté" },
  dry: {
    en: "the brush ran dry. one quick stroke",
    cs: "štětec vyschl. jeden svižný tah",
    fr: "le pinceau s'est vidé. un seul geste vif",
  },
  wide: { en: "straight, but it lands wide", cs: "rovná, ale míjí cíl", fr: "droit, mais il arrive à côté" },
  bows: {
    en: "it lands, but it bends on the way",
    cs: "trefí se, ale cestou se prohne",
    fr: "il arrive, mais il se courbe en route",
  },
  verdict0: { en: "ruler straight", cs: "jako podle pravítka", fr: "droit comme une règle" },
  verdict1: { en: "a clean line", cs: "čistá čára", fr: "un trait net" },
  verdict2: { en: "nearly there", cs: "skoro", fr: "presque" },
  verdict3: { en: "it wanders", cs: "trochu bloudí", fr: "il se promène" },
  verdict4: { en: "more arm, less wrist", cs: "víc paže, míň zápěstí", fr: "plus de bras, moins de poignet" },
  soFar: { en: "so far", cs: "zatím", fr: "jusqu'ici" },

  // results
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  average: {
    en: "the score is the average of all {n} strokes.",
    cs: "skóre je průměr všech {n} tahů.",
    fr: "le score est la moyenne des {n} traits.",
  },
  legend: {
    en: "red is the straight line you were asked for. a dashed frame means the ring was hidden or the ink was fading.",
    cs: "červená je přímka, o kterou šlo. čárkovaný rámeček znamená skrytý kroužek nebo blednoucí tuš.",
    fr: "en rouge, la droite demandée. un cadre en pointillés : anneau caché ou encre qui s'efface.",
  },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
