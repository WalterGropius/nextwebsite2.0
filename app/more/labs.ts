// Live experiments and the trainer's drills: one card each, with a title
// and a one-line description. /more lists them all; the trainer hub, the
// drill-to-drill links and the search palette read the /games ones through
// app/games/registry.ts. This file stands alone (it does not import the
// rest of /more's data) so those places stay light.

import type { Localized } from "@/lib/i18n/localize"

const PLAY: Localized = { en: "play", cs: "zahraj si", fr: "jouer" }

// Live experiments. Running code, not products.
export const LAB_LINKS: Array<{ href: string; title: string; sub: Localized; cta: Localized }> = [
  {
    href: "/experiments/ink",
    title: "ink * vgpu",
    sub: {
      en: "Fluid ink you stir with a finger. Typed WGSL on Vercel's vgpu.",
      cs: "Tekutá tuš, kterou mícháš prstem. Typovaný WGSL na vgpu od Vercelu.",
      fr: "De l'encre fluide à remuer du doigt. WGSL typé sur le vgpu de Vercel.",
    },
    cta: { en: "stir it", cs: "zamíchej", fr: "remuer" },
  },
  {
    href: "/experiments/flow",
    title: "flow * webgpu",
    sub: {
      en: "200,000 particles in WebGPU compute, WebGL 2 fallback.",
      cs: "200 000 částic ve WebGPU compute, záloha ve WebGL 2.",
      fr: "200 000 particules en compute WebGPU, repli WebGL 2.",
    },
    cta: { en: "run it", cs: "spusť", fr: "lancer" },
  },
  {
    href: "/boids",
    title: "boids",
    sub: {
      en: "Three rules, one flock. GPGPU, every knob exposed.",
      cs: "Tři pravidla, jedno hejno. GPGPU, všechny knoflíky venku.",
      fr: "Trois règles, une nuée. GPGPU, tous les réglages exposés.",
    },
    cta: PLAY,
  },
  {
    href: "/games/angles",
    title: "trace it",
    sub: {
      en: "A polygon flashes. Redraw it from memory.",
      cs: "Mnohoúhelník blikne. Obkresli ho zpaměti.",
      fr: "Un polygone clignote. Retrace-le de mémoire.",
    },
    cta: PLAY,
  },
  {
    href: "/games/glance",
    title: "glance",
    sub: {
      en: "A word flashes, half as long each time you read it. Lines, a vanishing page, a timed read an AI checks.",
      cs: "Blikne slovo, pokaždé na půl doby. Pak řádky, mizející stránka a čtení na čas, které zkontroluje AI.",
      fr: "Un mot apparaît, deux fois moins longtemps à chaque fois. Puis des lignes, une page qui s'efface, une lecture vérifiée par une IA.",
    },
    cta: PLAY,
  },
  {
    href: "/games/proportion",
    title: "proportion",
    sub: {
      en: "Read a rectangle as a fraction, 1 to 10 each side. Calm or against the clock.",
      cs: "Přečti obdélník jako zlomek, 1 až 10 na každé straně. V klidu, nebo na čas.",
      fr: "Lis un rectangle comme une fraction, de 1 à 10 par côté. Tranquille ou au chrono.",
    },
    cta: PLAY,
  },
  {
    href: "/games/shade",
    title: "shade",
    sub: {
      en: "One of five swatches is identical. The gap shrinks every time you get it right.",
      cs: "Jeden z pěti vzorků je stejný. Rozdíl se s každou správnou odpovědí zmenšuje.",
      fr: "Un échantillon sur cinq est identique. L'écart rétrécit à chaque bonne réponse.",
    },
    cta: PLAY,
  },
  {
    href: "/games/complement",
    title: "complement",
    sub: {
      en: "Find the colour exactly opposite on the wheel. The wrong ones creep closer.",
      cs: "Najdi barvu přesně naproti na kruhu. Ty špatné se přibližují.",
      fr: "Trouve la couleur exactement opposée sur le cercle. Les mauvaises se rapprochent.",
    },
    cta: PLAY,
  },
  {
    href: "/games/hueshift",
    title: "hue shift",
    sub: {
      en: "Two swatches, one nudged around the colour wheel. Say which way. The nudge gets smaller.",
      cs: "Dva vzorky, jeden pootočený na barevném kruhu. Řekni kterým směrem. Posun se zmenšuje.",
      fr: "Deux échantillons, l'un décalé sur le cercle chromatique. Dis dans quel sens. Le décalage rétrécit.",
    },
    cta: PLAY,
  },
  {
    href: "/games/mix",
    title: "mix",
    sub: {
      en: "Match a colour with three sliders in fifteen seconds. Light or paint.",
      cs: "Za patnáct vteřin trefíš barvu třemi posuvníky. Světlo, nebo barva.",
      fr: "Retrouve une couleur avec trois curseurs en quinze secondes. Lumière ou peinture.",
    },
    cta: PLAY,
  },
  {
    href: "/games/scale-vr",
    title: "scale",
    sub: {
      en: "How tall is the far box, in metres? In the browser, or in a headset where you can walk up to it.",
      cs: "Jak vysoká je ta vzdálená krabice, v metrech? V prohlížeči, nebo v headsetu, kde k ní můžeš dojít.",
      fr: "Quelle est la hauteur de la boîte au loin, en mètres ? Dans le navigateur, ou dans un casque où tu peux t'en approcher.",
    },
    cta: PLAY,
  },
  {
    href: "/games/balance",
    title: "balance",
    sub: {
      en: "Shapes have weight. Drag the loose one until the whole sheet balances on its centre.",
      cs: "Tvary mají váhu. Posuň ten volný tak, aby se celý list vyvážil na středu.",
      fr: "Les formes ont un poids. Déplace la pièce libre jusqu'à ce que la feuille s'équilibre en son centre.",
    },
    cta: PLAY,
  },
  {
    href: "/games/enso",
    title: "ensō",
    sub: {
      en: "One circle, one stroke, no corrections. Then the ink starts to fade behind the brush.",
      cs: "Jeden kruh, jeden tah, žádné opravy. Pak začne tuš za štětcem mizet.",
      fr: "Un cercle, un seul trait, sans retouche. Puis l'encre s'efface derrière le pinceau.",
    },
    cta: PLAY,
  },
  {
    href: "/games/pitch",
    title: "pitch",
    sub: {
      en: "Two tones. Was the second higher or lower? The gap shrinks from a semitone down.",
      cs: "Dva tóny. Byl ten druhý výš, nebo níž? Rozdíl se zmenšuje od půltónu dolů.",
      fr: "Deux notes. La seconde était-elle plus haute ou plus basse ? L'écart rétrécit à partir du demi-ton.",
    },
    cta: PLAY,
  },
  {
    href: "/games/pulse",
    title: "pulse",
    sub: {
      en: "Tap along with the click. Then the click goes quiet and you keep the beat alone.",
      cs: "Ťukej s metronomem. Pak metronom ztichne a rytmus držíš sám.",
      fr: "Tape avec le clic. Puis le clic se tait et tu gardes le tempo seul.",
    },
    cta: PLAY,
  },
  {
    href: "/games/divide",
    title: "divide",
    sub: {
      en: "Cut a line at a third, two fifths, the golden section. No ruler, no grid.",
      cs: "Rozděl čáru ve třetině, ve dvou pětinách, zlatým řezem. Bez pravítka, bez mřížky.",
      fr: "Coupe un trait au tiers, aux deux cinquièmes, à la section d'or. Sans règle, sans grille.",
    },
    cta: PLAY,
  },
  {
    href: "/games/parallel",
    title: "parallel",
    sub: {
      en: "Two lines, almost parallel. On which side would they meet? The angle shrinks with every hit.",
      cs: "Dvě čáry, skoro rovnoběžné. Na které straně by se protnuly? Úhel se s každým zásahem zmenšuje.",
      fr: "Deux traits presque parallèles. De quel côté se croiseraient-ils ? L'angle diminue à chaque réussite.",
    },
    cta: PLAY,
  },
  {
    href: "/games/interval",
    title: "interval",
    sub: {
      en: "Two notes. Name the distance between them. Every hit lets one more interval in.",
      cs: "Dva tóny. Pojmenuj vzdálenost mezi nimi. S každým zásahem přibude další interval.",
      fr: "Deux notes. Nomme la distance qui les sépare. Chaque réussite fait entrer un intervalle de plus.",
    },
    cta: PLAY,
  },
  {
    href: "/games/tune",
    title: "tune",
    sub: {
      en: "One string is right, yours is out. Turn it until they agree, by ear alone.",
      cs: "Jedna struna ladí, tvoje ne. Otáčej, dokud se neshodnou, jen podle ucha.",
      fr: "Une corde est juste, la tienne est fausse. Tourne jusqu'à ce qu'elles s'accordent, à l'oreille seulement.",
    },
    cta: PLAY,
  },
  {
    href: "/games/line",
    title: "line",
    sub: {
      en: "Two dots, one straight stroke, no corrections. Then the far ring hides, then the ink fades behind the brush.",
      cs: "Dva body, jeden rovný tah, žádné opravy. Pak cílový kroužek zmizí a tuš za štětcem začne blednout.",
      fr: "Deux points, un seul trait droit, sans retouche. Puis l'anneau d'arrivée se cache, puis l'encre s'efface derrière le pinceau.",
    },
    cta: PLAY,
  },
  {
    href: "/games/knight",
    title: "knight",
    sub: {
      en: "A knight and a marked square. Say how few moves it needs. The board opens up, then the clock closes in.",
      cs: "Jezdec a označené pole. Řekni, kolik nejméně tahů potřebuje. Šachovnice se otevírá, čas se krátí.",
      fr: "Un cavalier et une case marquée. Dis en combien de coups au minimum. L'échiquier s'ouvre, puis le temps se resserre.",
    },
    cta: PLAY,
  },
  {
    href: "/games/tick",
    title: "tick",
    sub: {
      en: "Hold for a set number of seconds with no clock on screen. See whether your inner clock runs fast or slow.",
      cs: "Drž zadaný počet sekund, bez hodin na obrazovce. Uvidíš, jestli ti vnitřní hodiny jdou napřed, nebo pozadu.",
      fr: "Tiens le nombre de secondes demandé, sans horloge à l'écran. Tu verras si ton horloge intérieure avance ou retarde.",
    },
    cta: PLAY,
  },
  {
    href: "/games/life",
    title: "life",
    sub: {
      en: "One generation of Conway's Game of Life is on the grid. Mark the next one in your head. Get it clean and the grid grows.",
      cs: "Na mřížce je jedna generace Conwayovy hry Život. Tu další vyznač z hlavy. Když je bez chyby, mřížka poroste.",
      fr: "Une génération du jeu de la vie de Conway est sur la grille. Marque la suivante de tête. Sans faute, la grille grandit.",
    },
    cta: PLAY,
  },
  {
    href: "/games/rotate",
    title: "rotate",
    sub: {
      en: "Two ink shapes: the same one turned, or its mirror image? The shapes grow, the angles stop being square and the clock shortens.",
      cs: "Dva tvary tuší: tentýž, jen otočený, nebo jeho zrcadlový obraz? Tvary rostou, úhly přestanou být pravé a času ubývá.",
      fr: "Deux formes à l'encre : la même, tournée, ou son image miroir ? Les formes grandissent, les angles cessent d'être droits et le temps raccourcit.",
    },
    cta: PLAY,
  },
  {
    href: "/games/kviz",
    title: "quiz",
    sub: {
      en: "Text, photos or links in, a quiz out. Built for my daughter's test on mammals.",
      cs: "Dovnitř text, fotky nebo odkazy, ven kvíz. Postavený kvůli dceřině písemce ze savců.",
      fr: "Du texte, des photos ou des liens en entrée, un quiz en sortie. Fait pour le contrôle de ma fille sur les mammifères.",
    },
    cta: PLAY,
  },
]
