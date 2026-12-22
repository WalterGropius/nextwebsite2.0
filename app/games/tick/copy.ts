import type { Localized } from "@/lib/i18n/localize"

// Everything /games/tick says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "tick", cs: "tik", fr: "tic" },
  blurb: {
    en: "No clock on the screen. Hold for the time you are given, let go when you think it has passed, and see how your inner clock runs.",
    cs: "Žádné hodiny na obrazovce. Drž tak dlouho, jak je zadáno, pusť, až si myslíš, že čas uplynul, a uvidíš, jak jdou tvoje vnitřní hodiny.",
    fr: "Aucune horloge à l'écran. Tiens le temps demandé, lâche quand tu penses qu'il est écoulé, et vois comment tourne ton horloge intérieure.",
  },
  intro: {
    en: "press and hold the pad, or the space bar, and let go when you think the time is up. six holds between three and thirteen seconds, in no particular order. within three percent is a full score; thirty percent off scores nothing. in the later rounds something on the screen will try to throw your count.",
    cs: "stiskni a drž plochu nebo mezerník a pusť, až si myslíš, že čas vypršel. šest pokusů od tří do třinácti sekund, na přeskáčku. do tří procent je plný počet bodů, při třiceti procentech vedle už nic. v pozdějších kolech se ti něco na obrazovce pokusí počítání rozhodit.",
    fr: "appuie sur la zone ou sur la barre d'espace, garde appuyé, et lâche quand tu penses que le temps est écoulé. six essais de trois à treize secondes, dans le désordre. à trois pour cent près, c'est le score plein ; à trente pour cent d'écart, plus rien. dans les dernières manches, quelque chose à l'écran essaiera de te faire perdre le compte.",
  },
  keysStart: {
    en: "enter starts, space holds",
    cs: "enter spouští, mezerník drží",
    fr: "entrée pour lancer, espace pour tenir",
  },
  keysNext: { en: "enter for the next one", cs: "enter pro další", fr: "entrée pour la suivante" },
  keysAgain: { en: "enter to play again", cs: "enter hraje znovu", fr: "entrée pour rejouer" },

  // numbers with their units; the spaces before % and s are non-breaking
  sec: { en: "{n} s", cs: "{n} s", fr: "{n} s" },
  pct: { en: "{n}%", cs: "{n} %", fr: "{n} %" },

  // a round
  holdFor: { en: "hold for", cs: "drž", fr: "tiens pendant" },
  padLabel: {
    en: "hold pad. press and hold for {n} seconds, then let go",
    cs: "plocha k držení. stiskni, drž {n} s a pusť",
    fr: "zone à tenir. appuie, tiens {n} s, puis lâche",
  },
  padIdle: { en: "press and hold", cs: "stiskni a drž", fr: "appuie et tiens" },
  padKeys: { en: "or hold the space bar", cs: "nebo drž mezerník", fr: "ou tiens la barre d'espace" },
  holding: { en: "holding", cs: "držíš", fr: "tu tiens" },
  letGo: { en: "let go when it's time", cs: "pusť, až bude čas", fr: "lâche quand c'est le moment" },
  tap: {
    en: "that was a tap. press and keep holding",
    cs: "to bylo jen ťuknutí. stiskni a drž dál",
    fr: "trop bref. appuie et garde appuyé",
  },
  void: {
    en: "interrupted. this one again",
    cs: "přerušeno. tohle kolo ještě jednou",
    fr: "interrompu. on refait celle-ci",
  },
  over: {
    en: "far too long, the round closed itself",
    cs: "moc dlouho, kolo se samo ukončilo",
    fr: "bien trop long, la manche s'est fermée toute seule",
  },

  // the reveal
  target: { en: "target", cs: "cíl", fr: "cible" },
  yours: { en: "yours", cs: "ty", fr: "toi" },
  early: { en: "early", cs: "moc brzy", fr: "trop tôt" },
  late: { en: "late", cs: "pozdě", fr: "trop tard" },
  spot: { en: "spot on", cs: "přesně", fr: "pile" },

  // results
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  avg: { en: "average error {n}", cs: "průměrná odchylka {n}", fr: "écart moyen {n}" },
  fast: {
    en: "your clock runs fast: you let go {n} early on average",
    cs: "tvoje hodiny se předcházejí: pouštíš v průměru o {n} dřív",
    fr: "ton horloge avance : tu lâches en moyenne {n} trop tôt",
  },
  slow: {
    en: "your clock runs slow: you let go {n} late on average",
    cs: "tvoje hodiny se zpožďují: pouštíš v průměru o {n} později",
    fr: "ton horloge retarde : tu lâches en moyenne {n} trop tard",
  },
  even: {
    en: "your clock keeps good time: no lean either way",
    cs: "tvoje hodiny jdou dobře: netáhnou ani na jednu stranu",
    fr: "ton horloge est à l'heure : elle ne penche d'aucun côté",
  },
  chart: {
    en: "each hold, shortest first: left of the line is early, right is late",
    cs: "jednotlivé pokusy od nejkratšího: vlevo od čáry brzy, vpravo pozdě",
    fr: "chaque essai, du plus court au plus long : à gauche du trait trop tôt, à droite trop tard",
  },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
