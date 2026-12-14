import type { Localized } from "@/lib/i18n/localize"

// Everything /games/life says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "life", cs: "život", fr: "vie" },
  blurb: {
    en: "Conway's Game of Life, run in your head. One generation is on the grid; mark the next one. Get it clean and the grid grows.",
    cs: "Conwayova hra Život, spočítaná z hlavy. Na mřížce je jedna generace; vyznač tu další. Když je bez chyby, mřížka poroste.",
    fr: "Le jeu de la vie de Conway, calculé de tête. Une génération est sur la grille ; marque la suivante. Sans faute, la grille grandit.",
  },
  intro: {
    en: "one grid shows the cells alive now. on its empty copy, mark the cells alive one step later, then check. a cell is born with exactly three live neighbours and survives with two or three; nothing lives beyond the edge. eight rounds. keys: arrows move, space marks, enter checks.",
    cs: "jedna mřížka ukazuje buňky, které žijí teď. na její prázdné kopii označ ty, které budou žít o krok později, a nech si to zkontrolovat. buňka se zrodí s přesně třemi živými sousedy a přežije se dvěma nebo třemi; za okrajem nežije nic. osm kol. klávesy: šipky posouvají, mezerník označí, enter zkontroluje.",
    fr: "une grille montre les cellules vivantes maintenant. sur sa copie vide, marque celles qui vivront un pas plus tard, puis vérifie. une cellule naît avec exactement trois voisines vivantes et survit avec deux ou trois ; rien ne vit hors de la grille. huit manches. clavier : flèches pour bouger, espace pour marquer, entrée pour vérifier.",
  },
  rules: {
    en: "born: exactly 3 neighbours · survives: 2 or 3 · beyond the edge: dead",
    cs: "zrodí se: přesně 3 sousedi · přežije: 2 nebo 3 · za okrajem: mrtvo",
    fr: "naît : exactement 3 voisines · survit : 2 ou 3 · hors de la grille : morte",
  },
  // the same three facts, short enough for one line on a phone
  rulesShort: {
    en: "born: 3 · survives: 2 or 3 · outside: dead",
    cs: "zrod: 3 · přežití: 2 nebo 3 · venku: mrtvo",
    fr: "naît : 3 · survit : 2 ou 3 · dehors : morte",
  },
  now: { en: "now", cs: "teď", fr: "maintenant" },
  next: { en: "one step later", cs: "o krok později", fr: "un pas après" },
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  check: { en: "check", cs: "zkontrolovat", fr: "vérifier" },
  clear: { en: "clear", cs: "smazat", fr: "effacer" },
  perfect: { en: "clean", cs: "bez chyby", fr: "sans faute" },
  offOne: { en: "1 cell off", cs: "1 buňka vedle", fr: "1 cellule fausse" },
  offFew: { en: "{n} cells off", cs: "{n} buňky vedle", fr: "{n} cellules fausses" },
  offMany: { en: "{n} cells off", cs: "{n} buněk vedle", fr: "{n} cellules fausses" },
  timeUp: { en: "time's up", cs: "čas vypršel", fr: "temps écoulé" },
  stillLife: {
    en: "a still life: nothing moves",
    cs: "zátiší: nic se nehne",
    fr: "une nature morte : rien ne bouge",
  },
  legendRight: { en: "right", cs: "správně", fr: "juste" },
  legendMissed: { en: "missed", cs: "chybí", fr: "oubliée" },
  legendExtra: { en: "extra", cs: "navíc", fr: "en trop" },
  // sits beside a little box with a digit in it
  legendCount: { en: "live neighbours", cs: "živí sousedi", fr: "voisines en vie" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  clean: { en: "{n} of {m} grids clean", cs: "{n} z {m} mřížek bez chyby", fr: "{n} grilles sur {m} sans faute" },
  largest: {
    en: "largest clean grid: {n} × {n}",
    cs: "největší mřížka bez chyby: {n} × {n}",
    fr: "plus grande grille sans faute : {n} × {n}",
  },
  none: { en: "no clean grid this time", cs: "tentokrát žádná mřížka bez chyby", fr: "aucune grille sans faute cette fois" },
  big: {
    en: "the big version: N-D Life, the same idea in up to eleven dimensions",
    cs: "velká verze: N-D Life, stejná myšlenka až v jedenácti rozměrech",
    fr: "la grande version : N-D Life, la même idée jusqu'en onze dimensions",
  },
  nowAria: {
    en: "the grid now: {n} live cells",
    cs: "mřížka teď: {n} živých buněk",
    fr: "la grille maintenant : {n} cellules vivantes",
  },
  nextAria: {
    en: "your answer: the grid one step later",
    cs: "tvoje odpověď: mřížka o krok později",
    fr: "ta réponse : la grille un pas plus tard",
  },
  cellAria: { en: "row {r}, column {c}", cs: "řádek {r}, sloupec {c}", fr: "ligne {r}, colonne {c}" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
