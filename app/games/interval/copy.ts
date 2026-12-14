import type { Localized } from "@/lib/i18n/localize"

// Everything /games/interval says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

// The twelve intervals by size in semitones, each under the name a music
// teacher would use in that language.
export const NAMES: Record<number, Localized> = {
  1: { en: "minor second", cs: "malá sekunda", fr: "seconde mineure" },
  2: { en: "major second", cs: "velká sekunda", fr: "seconde majeure" },
  3: { en: "minor third", cs: "malá tercie", fr: "tierce mineure" },
  4: { en: "major third", cs: "velká tercie", fr: "tierce majeure" },
  5: { en: "perfect fourth", cs: "čistá kvarta", fr: "quarte juste" },
  6: { en: "tritone", cs: "tritón", fr: "triton" },
  7: { en: "perfect fifth", cs: "čistá kvinta", fr: "quinte juste" },
  8: { en: "minor sixth", cs: "malá sexta", fr: "sixte mineure" },
  9: { en: "major sixth", cs: "velká sexta", fr: "sixte majeure" },
  10: { en: "minor seventh", cs: "malá septima", fr: "septième mineure" },
  11: { en: "major seventh", cs: "velká septima", fr: "septième majeure" },
  12: { en: "octave", cs: "oktáva", fr: "octave" },
}

export const C = {
  title: { en: "interval", cs: "interval", fr: "intervalle" },
  blurb: {
    en: "Two notes. Name the distance between them. It starts with an octave, a fifth and a major third, and every hit lets one more interval in.",
    cs: "Dva tóny. Pojmenuj vzdálenost mezi nimi. Začíná to oktávou, kvintou a velkou tercií a s každým zásahem přibude další interval.",
    fr: "Deux notes. Nomme la distance qui les sépare. On commence avec l'octave, la quinte et la tierce majeure, et chaque réussite fait entrer un intervalle de plus.",
  },
  intro: {
    en: "two notes, one after the other. which interval was it? three are in play at first: octave, perfect fifth, major third. a hit lets the next one in, a miss sends the newest back out. later the pairs also fall, and then sound together. twelve rounds. you can hear a pair again, but that costs the first-listen bonus. headphones help.",
    cs: "dva tóny po sobě. jaký to byl interval? na začátku jsou ve hře tři: oktáva, čistá kvinta, velká tercie. zásah pustí do hry další, chyba pošle ten nejnovější zase ven. později jdou tóny i dolů a nakonec zní zároveň. dvanáct kol. dvojici si můžeš pustit znovu, ale přijdeš o bonus za první poslech. se sluchátky to jde líp.",
    fr: "deux notes, l'une après l'autre. quel intervalle était-ce ? trois sont en jeu au départ : octave, quinte juste, tierce majeure. une réussite en fait entrer un autre, une erreur renvoie le dernier arrivé. plus tard les notes descendent aussi, puis sonnent ensemble. douze tours. tu peux réécouter, mais tu perds le bonus de première écoute. un casque aide.",
  },
  keys: {
    en: "number row: the nth key is n semitones (1 to 9, 0, then the two keys after it). space or r plays it again, enter moves on",
    cs: "číselná řada: n-tá klávesa je n půltónů (1 až 9, 0 a dvě klávesy za ní). mezerník nebo r pustí dvojici znovu, enter jde dál",
    fr: "rangée des chiffres : la n-ième touche vaut n demi-tons (1 à 9, 0, puis les deux touches suivantes). espace ou r pour réécouter, entrée pour continuer",
  },
  test: { en: "test tone", cs: "zkušební tón", fr: "son d'essai" },
  testHint: {
    en: "set a comfortable volume. no sound? check the volume, and the silent switch on a phone.",
    cs: "nastav si příjemnou hlasitost. nic neslyšíš? zkontroluj hlasitost a na telefonu tichý režim.",
    fr: "règle un volume confortable. aucun son ? vérifie le volume et, sur un téléphone, le mode silencieux.",
  },
  noAudio: {
    en: "this browser has no web audio, so there is nothing to hear. try another one.",
    cs: "tenhle prohlížeč neumí web audio, takže tu není co slyšet. zkus jiný.",
    fr: "ce navigateur n'a pas de web audio, il n'y a donc rien à entendre. essaie avec un autre.",
  },
  inPlay: { en: "in play", cs: "ve hře", fr: "en jeu" },
  listen: { en: "listen", cs: "poslouchej", fr: "écoute" },
  ask: { en: "which interval?", cs: "jaký interval?", fr: "quel intervalle ?" },
  again: { en: "hear again", cs: "pustit znovu", fr: "réécouter" },
  againKey: { en: "hear again, space or r", cs: "pustit znovu, mezerník nebo r", fr: "réécouter, espace ou r" },
  yourPick: { en: "your pick", cs: "tvoje volba", fr: "ton choix" },
  nextKey: { en: "next, enter key", cs: "další, klávesa enter", fr: "suivant, touche entrée" },
  resultsKey: { en: "results, enter key", cs: "výsledky, klávesa enter", fr: "résultats, touche entrée" },
  locked: { en: "not in play yet", cs: "zatím mimo hru", fr: "pas encore en jeu" },
  up: { en: "rising", cs: "nahoru", fr: "ascendant" },
  down: { en: "falling", cs: "dolů", fr: "descendant" },
  together: { en: "together", cs: "zároveň", fr: "ensemble" },
  // Czech counts three ways: 1 půltón, 2 to 4 půltóny, 5 and more půltónů.
  semitoneOne: { en: "{n} semitone", cs: "{n} půltón", fr: "{n} demi-ton" },
  semitoneFew: { en: "{n} semitones", cs: "{n} půltóny", fr: "{n} demi-tons" },
  semitoneMany: { en: "{n} semitones", cs: "{n} půltónů", fr: "{n} demi-tons" },
  right: { en: "right", cs: "správně", fr: "juste" },
  wrong: { en: "missed", cs: "vedle", fr: "à côté" },
  newIn: { en: "new: {name}", cs: "nově: {name}", fr: "nouveau : {name}" },
  backOut: { en: "back out: {name}", cs: "zpátky ven: {name}", fr: "ressort : {name}" },
  itWas: { en: "it was: {name}", cs: "byl to interval: {name}", fr: "c'était : {name}" },
  youSaid: { en: "you said: {name}", cs: "tvoje volba: {name}", fr: "tu as dit : {name}" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  hits: { en: "{n} of {m} right", cs: "{n} z {m} správně", fr: "{n} sur {m} justes" },
  widest: {
    en: "most intervals in play: {n} of {m}",
    cs: "nejvíc intervalů ve hře: {n} z {m}",
    fr: "le plus d'intervalles en jeu : {n} sur {m}",
  },
  // the colon is part of the label: French sets a space before it
  mixedUp: { en: "mixed up:", cs: "spletené:", fr: "confondus :" },
  mixedPair: { en: "{a} (you said {b})", cs: "{a} (tvoje volba: {b})", fr: "{a} (tu as dit {b})" },
  clean: { en: "nothing mixed up", cs: "nic spleteného", fr: "rien de confondu" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
