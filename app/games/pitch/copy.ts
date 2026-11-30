import type { Localized } from "@/lib/i18n/localize"

// Everything /games/pitch says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "pitch", cs: "výška tónu", fr: "hauteur" },
  blurb: {
    en: "Two tones, one after the other. Say whether the second was higher or lower. The gap shrinks with every hit, down to a few cents.",
    cs: "Dva tóny po sobě. Řekni, jestli byl druhý vyšší, nebo nižší. Rozdíl se s každým zásahem zmenšuje, až na pár centů.",
    fr: "Deux sons, l'un après l'autre. Dis si le second était plus aigu ou plus grave. L'écart diminue à chaque réussite, jusqu'à quelques cents.",
  },
  intro: {
    en: "two tones, one after the other. was the second higher or lower? the gap starts at a semitone and shrinks with every hit. twelve rounds. you can hear a pair again, but that costs the speed bonus. headphones help.",
    cs: "dva tóny po sobě. byl druhý vyšší, nebo nižší? rozdíl začíná na půltónu a s každým zásahem se zmenšuje. dvanáct kol. tóny si můžeš pustit znovu, ale přijdeš o bonus za rychlost. se sluchátky to jde líp.",
    fr: "deux sons, l'un après l'autre. le second était-il plus aigu ou plus grave ? l'écart part d'un demi-ton et diminue à chaque réussite. douze tours. tu peux réécouter, mais tu perds le bonus de vitesse. un casque aide.",
  },
  keys: {
    en: "arrow up or down answers, space or r plays it again",
    cs: "šipka nahoru nebo dolů odpovídá, mezerník nebo r pustí tóny znovu",
    fr: "flèche haut ou bas pour répondre, espace ou r pour réécouter",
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
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  listen: { en: "listen", cs: "poslouchej", fr: "écoute" },
  ask: { en: "higher or lower?", cs: "vyšší, nebo nižší?", fr: "plus aigu ou plus grave ?" },
  higher: { en: "higher", cs: "vyšší", fr: "plus aigu" },
  lower: { en: "lower", cs: "nižší", fr: "plus grave" },
  again: { en: "hear again", cs: "pustit znovu", fr: "réécouter" },
  higherKey: { en: "higher, arrow up key", cs: "vyšší, šipka nahoru", fr: "plus aigu, flèche haut" },
  lowerKey: { en: "lower, arrow down key", cs: "nižší, šipka dolů", fr: "plus grave, flèche bas" },
  againKey: { en: "hear again, space or r", cs: "pustit znovu, mezerník nebo r", fr: "réécouter, espace ou r" },
  // Czech counts cents two ways: "49 centů", but "5,8 centu" after a decimal.
  cents: { en: "cents", cs: "centů", fr: "cents" },
  centsDecimal: { en: "cents", cs: "centu", fr: "cents" },
  hz: { en: "Hz", cs: "Hz", fr: "Hz" },
  wentUp: { en: "{n} higher", cs: "o {n} vyšší", fr: "plus aigu de {n}" },
  wentDown: { en: "{n} lower", cs: "o {n} nižší", fr: "plus grave de {n}" },
  saidUp: {
    en: "the second tone was {n} higher",
    cs: "druhý tón byl o {n} vyšší",
    fr: "le second son était plus aigu de {n}",
  },
  saidDown: {
    en: "the second tone was {n} lower",
    cs: "druhý tón byl o {n} nižší",
    fr: "le second son était plus grave de {n}",
  },
  tick: { en: "one tick = 10 cents", cs: "jeden dílek = 10 centů", fr: "une graduation = 10 cents" },
  right: { en: "right", cs: "správně", fr: "juste" },
  wrong: { en: "wrong way", cs: "opačně", fr: "mauvais sens" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  hits: { en: "{n} of {m} right", cs: "{n} z {m} správně", fr: "{n} sur {m} justes" },
  smallest: {
    en: "smallest gap you got right",
    cs: "nejmenší správně určený rozdíl",
    fr: "plus petit écart trouvé",
  },
  semitone: {
    en: "a semitone, one piano key to the next, is 100 cents.",
    cs: "půltón, tedy krok z jedné klávesy klavíru na sousední, má 100 centů.",
    fr: "un demi-ton, d'une touche de piano à sa voisine, fait 100 cents.",
  },
  floor: {
    en: "that is as fine as this game goes.",
    cs: "jemnější rozdíl už tahle hra nehraje.",
    fr: "ce jeu ne descend pas plus bas.",
  },
  none: { en: "no hits this time", cs: "tentokrát žádný zásah", fr: "aucune réussite cette fois" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
