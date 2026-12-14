import type { Localized } from "@/lib/i18n/localize"

// Everything /games/rotate says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "rotate", cs: "otoč", fr: "rotation" },
  blurb: {
    en: "Two ink shapes. The right one is the left one turned, or turned and flipped. Say which before the clock does. The shapes grow and the angles stop being square.",
    cs: "Dva tvary tuší. Ten vpravo je ten levý, jen otočený, nebo otočený a převrácený. Řekni který, než dojde čas. Tvary rostou a úhly přestanou být pravé.",
    fr: "Deux formes à l'encre. Celle de droite est celle de gauche, tournée, ou tournée et retournée. Dis laquelle avant la fin du temps. Les formes grandissent et les angles cessent d'être droits.",
  },
  intro: {
    en: "two shapes, side by side. turn the right one in your head until it lies on the left one. if it fits, they are the same. if it only fits after flipping it over, it is mirrored. fourteen rounds, and the clock gets shorter with every hit. left arrow: same. right arrow: mirrored.",
    cs: "dva tvary vedle sebe. otáčej v duchu tím pravým, dokud nelehne na levý. když sedí, jsou stejné. když sedí až po převrácení, je zrcadlový. čtrnáct kol a s každým zásahem je času míň. šipka vlevo: stejný. šipka vpravo: zrcadlový.",
    fr: "deux formes côte à côte. tourne de tête celle de droite jusqu'à la poser sur celle de gauche. si elle s'ajuste, ce sont les mêmes. si elle ne s'ajuste qu'une fois retournée, c'est son miroir. quatorze manches, et le temps raccourcit à chaque réussite. flèche gauche : identique. flèche droite : miroir.",
  },
  same: { en: "same", cs: "stejný", fr: "identique" },
  mirrored: { en: "mirrored", cs: "zrcadlový", fr: "miroir" },
  level: { en: "level", cs: "úroveň", fr: "niveau" },
  right: { en: "right", cs: "správně", fr: "juste" },
  wrong: { en: "wrong", cs: "špatně", fr: "faux" },
  late: { en: "too slow", cs: "pozdě", fr: "trop lent" },
  wasSame: {
    en: "same shape, turned {n}°",
    cs: "stejný tvar, otočený o {n}°",
    fr: "même forme, tournée de {n}°",
  },
  wasMirrored: {
    en: "mirrored: turn it all you like, it never fits",
    cs: "zrcadlový: ať ho točíš jakkoli, nesedne",
    fr: "miroir : tourne-la tant que tu veux, elle ne s'ajuste pas",
  },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  hits: { en: "{n} of {m} right", cs: "{n} z {m} správně", fr: "{n} sur {m} justes" },
  top: {
    en: "highest level reached: {n}",
    cs: "nejvyšší dosažená úroveň: {n}",
    fr: "plus haut niveau atteint : {n}",
  },
  stageAria: {
    en: "two shapes: the one on the right is the one on the left, turned or turned and mirrored",
    cs: "dva tvary: ten vpravo je ten vlevo, otočený, nebo otočený a zrcadlově převrácený",
    fr: "deux formes : celle de droite est celle de gauche, tournée, ou tournée et en miroir",
  },
  sameAria: {
    en: "same shape, only turned (left arrow)",
    cs: "stejný tvar, jen otočený (šipka vlevo)",
    fr: "même forme, seulement tournée (flèche gauche)",
  },
  mirroredAria: {
    en: "mirrored shape (right arrow)",
    cs: "zrcadlový tvar (šipka vpravo)",
    fr: "forme en miroir (flèche droite)",
  },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""))
