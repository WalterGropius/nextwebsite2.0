import type { Localized } from "@/lib/i18n/localize"

// Everything /games/enso says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "ensō", cs: "ensó", fr: "ensō" },
  blurb: {
    en: "An ensō is a circle brushed in one stroke in zen practice. Draw five by hand: one stroke each, no undo, no corrections. Each is scored on how round it is and how well it closes.",
    cs: "Ensó je kruh, který se v zenové praxi maluje štětcem jedním tahem. Nakresli jich pět od ruky: každý jedním tahem, bez vracení a bez oprav. Hodnotí se, jak je kulatý a jak dobře se uzavře.",
    fr: "Un ensō est un cercle tracé d'un seul coup de pinceau dans la pratique zen. Dessines-en cinq à main levée : un seul trait chacun, sans retour ni retouche. Chacun est noté sur sa rondeur et sur sa fermeture.",
  },
  intro: {
    en: "press, draw a circle in one stroke, lift. what you draw is what counts. slow gives a thick line, fast a thin one. use the sheet: small circles lose points. five circles, and from the fourth on the ink fades a moment behind the brush, so you draw from the body, not the eye.",
    cs: "přilož, jedním tahem nakresli kruh, zvedni. co nakreslíš, to platí. pomalý tah je silný, rychlý tenký. využij celý list: malé kruhy ztrácejí body. pět kruhů a od čtvrtého tuš za štětcem po chvilce mizí, takže kreslíš tělem, ne okem.",
    fr: "pose, trace un cercle d'un seul trait, lève. ce qui est tracé compte. lent, le trait est épais ; rapide, il est fin. occupe la feuille : les petits cercles perdent des points. cinq cercles, et à partir du quatrième l'encre s'efface un instant derrière le pinceau : tu dessines avec le corps, pas avec l'œil.",
  },
  keysStart: { en: "enter to start", cs: "enter spustí", fr: "entrée pour lancer" },
  keysNext: { en: "or press enter", cs: "nebo stiskni enter", fr: "ou appuie sur entrée" },
  keysAgain: { en: "enter to play again", cs: "enter hraje znovu", fr: "entrée pour rejouer" },
  count: { en: "circle {n} / {m}", cs: "kruh {n} / {m}", fr: "cercle {n} / {m}" },
  hint: { en: "one stroke. lift to finish.", cs: "jeden tah. zvednutím končíš.", fr: "un seul trait. lève pour finir." },
  fadeHint: {
    en: "the ink fades now. trust your arm.",
    cs: "tuš teď mizí. věř své ruce.",
    fr: "l'encre s'efface maintenant. fie-toi à ton bras.",
  },
  rule: { en: "no undo, no corrections", cs: "bez vracení, bez oprav", fr: "ni retour, ni retouche" },
  fadeTag: { en: "fading ink", cs: "mizející tuš", fr: "encre fugitive" },
  sheet: { en: "sheet to draw on", cs: "list na kreslení", fr: "feuille à dessiner" },
  roundness: { en: "roundness", cs: "kulatost", fr: "rondeur" },
  closure: { en: "closure", cs: "uzavření", fr: "fermeture" },
  fit: { en: "best-fit circle", cs: "nejbližší přesný kruh", fr: "cercle le plus proche" },
  notCircle: { en: "that's not a circle", cs: "tohle není kruh", fr: "ce n'est pas un cercle" },
  tooSmall: { en: "too small, use the sheet", cs: "moc malý, využij list", fr: "trop petit, occupe la feuille" },
  open: { en: "left open", cs: "nedovřený", fr: "resté ouvert" },
  over: { en: "ran on too far", cs: "přetažený", fr: "trop prolongé" },
  verdict0: { en: "a rare one", cs: "vzácný kousek", fr: "une rareté" },
  verdict1: { en: "steady hand", cs: "jistá ruka", fr: "main sûre" },
  verdict2: { en: "decent", cs: "slušný", fr: "honnête" },
  verdict3: { en: "wobbly", cs: "rozklepaný", fr: "tremblé" },
  verdict4: { en: "rough", cs: "kostrbatý", fr: "brouillon" },
  soFar: { en: "so far", cs: "zatím", fr: "jusqu'ici" },
  average: { en: "average of {n}", cs: "průměr z {n}", fr: "moyenne sur {n}" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  legend: {
    en: "dashed sheets were drawn with fading ink",
    cs: "čárkované listy jsou kreslené mizející tuší",
    fr: "les feuilles en pointillé ont été tracées à l'encre fugitive",
  },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
