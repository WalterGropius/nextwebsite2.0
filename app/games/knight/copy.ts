import type { Localized } from "@/lib/i18n/localize"

// Everything /games/knight says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "knight", cs: "jezdec", fr: "cavalier" },
  blurb: {
    en: "A knight, a marked square, and one question: how few moves does it need? Nothing moves on the board. You do the jumping in your head.",
    cs: "Jezdec, označené pole a jedna otázka: kolik tahů mu stačí? Na šachovnici se nic nehýbe. Skáčeš v hlavě.",
    fr: "Un cavalier, une case marquée et une seule question : en combien de coups au minimum y arrive-t-il ? Rien ne bouge sur l'échiquier. C'est dans ta tête que ça saute.",
  },
  intro: {
    en: "the knight moves in an L: two squares one way, one square across. count the fewest moves from the knight to the red ring and press the number. it starts with near squares, then opens the whole board, then the clock gets shorter. twelve rounds. digit keys 1 to 6 work too.",
    cs: "jezdec skáče do L: dvě pole jedním směrem, jedno do strany. spočítej nejmenší počet tahů od jezdce k červenému kroužku a stiskni číslo. začíná se blízkými poli, pak se otevře celá šachovnice a nakonec ubývá čas. dvanáct kol. fungují i klávesy 1 až 6.",
    fr: "le cavalier se déplace en L : deux cases dans un sens, une sur le côté. compte le plus petit nombre de coups entre le cavalier et l'anneau rouge, puis appuie sur le chiffre. ça commence par des cases proches, puis tout l'échiquier s'ouvre, puis le temps se resserre. douze manches. les touches 1 à 6 marchent aussi.",
  },
  keysStart: { en: "enter to start", cs: "enter spustí", fr: "entrée pour lancer" },
  keysAgain: { en: "enter to play again", cs: "enter hraje znovu", fr: "entrée pour rejouer" },
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  board: {
    en: "chessboard. knight on {a}, target on {b}",
    cs: "šachovnice. jezdec na {a}, cíl na {b}",
    fr: "échiquier. cavalier en {a}, cible en {b}",
  },
  ask: { en: "fewest moves?", cs: "nejméně tahů?", fr: "combien de coups au minimum ?" },
  answer: { en: "moves: {n}", cs: "počet tahů: {n}", fr: "coups : {n}" },
  right: { en: "right", cs: "správně", fr: "juste" },
  wrong: { en: "no, it takes {n}", cs: "ne, stačí {n}", fr: "non, il en faut {n}" },
  late: { en: "too slow, it takes {n}", cs: "pozdě, stačí {n}", fr: "trop lent, il en faut {n}" },
  route: { en: "one shortest route", cs: "jedna z nejkratších cest", fr: "un des plus courts chemins" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  hits: { en: "{n} of {m} right", cs: "{n} z {m} správně", fr: "{n} sur {m} justes" },
  reach: {
    en: "most moves you counted right: {n}",
    cs: "nejvíc tahů spočítaných správně: {n}",
    fr: "plus grand nombre de coups compté juste : {n}",
  },
  none: { en: "no hits this time", cs: "tentokrát žádný zásah", fr: "aucune réussite cette fois" },
  top: { en: "highest level: {n}", cs: "nejvyšší úroveň: {n}", fr: "niveau le plus haut : {n}" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
