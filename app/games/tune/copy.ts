import type { Localized } from "@/lib/i18n/localize"

// Everything /games/tune says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "tune", cs: "ladění", fr: "accordage" },
  blurb: {
    en: "One string is right. The other is yours, and it is out. Turn it until the two agree, then lock it in. Nothing on screen says how close you are.",
    cs: "Jedna struna ladí. Druhá je tvoje a neladí. Otáčej, dokud se neshodnou, a pak to potvrď. Na obrazovce ti nic neprozradí, jak blízko jsi.",
    fr: "Une corde est juste. L'autre est la tienne, et elle est fausse. Tourne jusqu'à ce qu'elles s'accordent, puis valide. Rien à l'écran ne dit si tu es près du but.",
  },
  intro: {
    en: "a reference string, and yours, which is out of tune. drag the wheel until the two agree, then lock it in. there is no readout and the wheel starts somewhere new every round, so only your ear knows. sound both together and listen for the beating: a slow wobble that calms as you close in and stops when the strings agree. eight rounds. do well and it gets harder: other registers, shorter notes, plainer tones, and in the end no playing both at once. headphones help.",
    cs: "referenční struna a ta tvoje, která neladí. táhni kolečkem, dokud se neshodnou, a pak to potvrď. nikde není žádný údaj a kolečko začíná pokaždé jinde, takže to ví jen tvoje ucho. pusť obě naráz a poslouchej zázněje: pomalé vlnění, které se zklidňuje, jak se blížíš, a ustane, když struny ladí. osm kol. když ti to jde, přituhuje: jiné polohy, kratší tóny, chudší barva a nakonec žádné obě naráz. se sluchátky to jde líp.",
    fr: "une corde de référence, et la tienne, qui est fausse. fais glisser la molette jusqu'à ce qu'elles s'accordent, puis valide. il n'y a aucun affichage et la molette repart d'ailleurs à chaque tour : seule ton oreille sait. joue les deux ensemble et écoute les battements : une lente ondulation qui se calme quand tu approches et s'arrête quand les cordes sont accordées. huit tours. si ça va bien, ça se corse : d'autres registres, des notes plus courtes, des sons plus pauvres, et à la fin plus moyen de jouer les deux à la fois. un casque aide.",
  },
  keys: {
    en: "arrows turn finely, shift + arrows coarsely. 1 reference, 2 yours, 3 both, space repeats the last one, enter locks it in",
    cs: "šipky ladí jemně, shift + šipky hrubě. 1 vzor, 2 tvoje, 3 obě, mezerník zopakuje poslední, enter potvrdí",
    fr: "les flèches tournent finement, maj + flèches plus vite. 1 référence, 2 la tienne, 3 les deux, espace rejoue la dernière, entrée valide",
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
  prompt: {
    en: "turn yours until the two agree",
    cs: "otáčej, dokud se neshodnou",
    fr: "tourne jusqu'à ce qu'elles s'accordent",
  },
  promptAlone: {
    en: "one string at a time from here",
    cs: "odteď jen jedna struna naráz",
    fr: "une seule corde à la fois désormais",
  },
  reference: { en: "reference", cs: "vzor", fr: "référence" },
  yours: { en: "yours", cs: "tvoje", fr: "la tienne" },
  both: { en: "both", cs: "obě", fr: "les deux" },
  hearReference: { en: "hear the reference, key 1", cs: "pustit vzor, klávesa 1", fr: "écouter la référence, touche 1" },
  hearYours: { en: "hear yours, key 2", cs: "pustit tvoji strunu, klávesa 2", fr: "écouter la tienne, touche 2" },
  hearBoth: {
    en: "hear both together, key 3",
    cs: "pustit obě naráz, klávesa 3",
    fr: "écouter les deux ensemble, touche 3",
  },
  wheel: {
    en: "tuning wheel: drag left to go lower, right to go higher, or use the arrow keys",
    cs: "ladicí kolečko: tahem doleva níž, doprava výš, nebo šipkami",
    fr: "molette d'accord : glisse à gauche pour descendre, à droite pour monter, ou utilise les flèches",
  },
  lower: { en: "lower", cs: "níž", fr: "plus bas" },
  higher: { en: "higher", cs: "výš", fr: "plus haut" },
  lowerStep: { en: "a touch lower", cs: "o kousek níž", fr: "un peu plus bas" },
  higherStep: { en: "a touch higher", cs: "o kousek výš", fr: "un peu plus haut" },
  commit: { en: "lock it in", cs: "potvrdit", fr: "valider" },
  commitKey: { en: "lock it in, enter key", cs: "potvrdit, klávesa enter", fr: "valider, touche entrée" },
  nextKey: { en: "next, enter key", cs: "další, klávesa enter", fr: "suivant, touche entrée" },
  resultsKey: { en: "results, enter key", cs: "výsledky, klávesa enter", fr: "résultats, touche entrée" },
  inTune: { en: "in tune", cs: "ladí", fr: "c'est juste" },
  dead: { en: "dead on", cs: "přesně", fr: "pile dessus" },
  sharp: { en: "{n} sharp", cs: "o {n} výš", fr: "{n} trop haut" },
  flat: { en: "{n} flat", cs: "o {n} níž", fr: "{n} trop bas" },
  gaugeFlat: { en: "flat", cs: "níž", fr: "trop bas" },
  gaugeSharp: { en: "sharp", cs: "výš", fr: "trop haut" },
  // Czech counts three ways (1 cent, 2 to 4 centy, 5 and more centů) and
  // takes "centu" after a decimal. French keeps the singular below two.
  centOne: { en: "cent", cs: "cent", fr: "cent" },
  centFew: { en: "cents", cs: "centy", fr: "cents" },
  centMany: { en: "cents", cs: "centů", fr: "cents" },
  centDecimal: { en: "cents", cs: "centu", fr: "cents" },
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  average: { en: "average miss {n}", cs: "průměrná odchylka {n}", fr: "écart moyen {n}" },
  closest: { en: "closest {n}", cs: "nejblíž {n}", fr: "au plus près {n}" },
  rounds: {
    en: "where your eight strings ended up",
    cs: "kde tvých osm strun skončilo",
    fr: "où tes huit cordes ont fini",
  },
  topLevel: { en: "top level reached: {n} of {m}", cs: "nejvyšší úroveň: {n} z {m}", fr: "niveau le plus haut : {n} sur {m}" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
