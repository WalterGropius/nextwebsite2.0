import type { Localized } from "@/lib/i18n/localize"

// Everything /games/divide says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "divide", cs: "řez", fr: "coupe" },
  blurb: {
    en: "A line and a place to cut it: a third, two fifths, the golden section. Proportion from the making side: this time you don't read the ratio, you set it. No ruler, no grid.",
    cs: "Čára a místo, kde ji říznout: třetina, dvě pětiny, zlatý řez. Proporce z druhé strany: tentokrát poměr neodhaduješ, ale děláš. Bez pravítka, bez mřížky.",
    fr: "Un trait et un endroit où le couper : un tiers, deux cinquièmes, la section d'or. La proportion côté atelier : cette fois on ne lit pas le rapport, on le pose. Sans règle, sans grille.",
  },
  intro: {
    en: "a line with a dot by one end, and a place to cut it. slide the red mark to that place, measured from the dotted end, then cut. ten rounds. do well and the fractions get harder, the line tilts, and a clock starts.",
    cs: "čára s tečkou u jednoho konce a místo, kde ji máš říznout. posuň červenou značku na to místo, měřeno od konce s tečkou, a řízni. deset kol. když se daří, zlomky přitvrdí, čára se nakloní a rozběhne se čas.",
    fr: "un trait avec un point près d'un bout, et un endroit où le couper. glisse la marque rouge à cet endroit, mesuré depuis le bout marqué d'un point, puis coupe. dix tours. si ça va bien, les fractions se corsent, le trait s'incline et un chrono démarre.",
  },
  // shown where there is a keyboard
  keys: {
    en: "arrow keys nudge the mark, shift for bigger steps, enter cuts",
    cs: "šipky posouvají značku, se shiftem po větších krocích, enter řeže",
    fr: "les flèches déplacent la marque, maj pour de plus grands pas, entrée coupe",
  },
  // shown on touch screens
  touch: {
    en: "tap the line, or drag from anywhere on the sheet so your finger doesn't hide the mark",
    cs: "ťukni na čáru, nebo táhni odkudkoli na listu, ať si značku nezakryješ prstem",
    fr: "touche le trait, ou glisse depuis n'importe où sur la feuille pour ne pas cacher la marque avec ton doigt",
  },
  // small label over the target: "cut at" / "1/3" / "of the length, from the dotted end"
  cutAt: { en: "cut at", cs: "řízni v", fr: "coupe à" },
  fromDot: {
    en: "of the length, from the dotted end",
    cs: "délky od konce s tečkou",
    fr: "de la longueur, depuis le bout marqué d'un point",
  },
  golden: { en: "golden section", cs: "zlatý řez", fr: "section d'or" },
  goldenLong: {
    en: "the longer part by the dot",
    cs: "delší díl u tečky",
    fr: "la grande partie du côté du point",
  },
  goldenShort: {
    en: "the shorter part by the dot",
    cs: "kratší díl u tečky",
    fr: "la petite partie du côté du point",
  },
  hint: {
    en: "slide the red mark there, then cut",
    cs: "posuň tam červenou značku a řízni",
    fr: "glisse la marque rouge jusque-là, puis coupe",
  },
  timed: { en: "against the clock now", cs: "teď na čas", fr: "contre la montre, maintenant" },
  cut: { en: "cut", cs: "říznout", fr: "couper" },
  keysPlay: {
    en: "arrows nudge · enter cuts",
    cs: "šipky posouvají · enter řeže",
    fr: "flèches pour déplacer · entrée pour couper",
  },
  keysNext: { en: "enter for the next one", cs: "enter pro další", fr: "entrée pour la suivante" },
  keysResults: { en: "enter for the results", cs: "enter pro výsledky", fr: "entrée pour les résultats" },
  sheet: {
    en: "the sheet: a line with a dot by one end and a red mark on it. drag the mark, or nudge it with the arrow keys.",
    cs: "list: čára s tečkou u jednoho konce a na ní červená značka. přetáhni značku, nebo ji posuň šipkami.",
    fr: "la feuille : un trait avec un point près d'un bout et une marque rouge dessus. fais glisser la marque ou déplace-la avec les flèches.",
  },
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  // read out after the error: "2.4% off"
  off: { en: "off", cs: "vedle", fr: "d'écart" },
  timeUp: { en: "time's up", cs: "čas vypršel", fr: "temps écoulé" },
  verdict0: { en: "dead on", cs: "přesně", fr: "pile dessus" },
  verdict1: { en: "close", cs: "blízko", fr: "tout près" },
  verdict2: { en: "roughly", cs: "zhruba", fr: "à peu près" },
  verdict3: { en: "wide", cs: "dost vedle", fr: "à côté" },
  verdict4: { en: "way off", cs: "úplně mimo", fr: "loin du compte" },
  legendYours: { en: "your cut", cs: "tvůj řez", fr: "ta coupe" },
  legendTrue: { en: "the true cut", cs: "správný řez", fr: "la vraie coupe" },
  avgErr: {
    en: "average error, in % of the line",
    cs: "průměrná odchylka v % délky čáry",
    fr: "écart moyen, en % de la longueur du trait",
  },
  // {v} is one of the verdicts above, {mm} the same error on a line 300 mm long
  summary: {
    en: "{v}. on a line 30 cm long that's about {mm} mm off.",
    cs: "{v}. na třiceticentimetrové čáře je to asi {mm} mm vedle.",
    fr: "{v}. sur un trait de 30 cm, ça fait environ {mm} mm d'écart.",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
