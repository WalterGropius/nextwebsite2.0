import type { Localized } from "@/lib/i18n/localize"

// Everything /games/pulse says, hand-written in en / cs / fr.
// Other site languages fall back to English (pick()).

export const C = {
  title: { en: "pulse", cs: "pulz", fr: "pulsation" },
  blurb: {
    en: "Four clicks, then silence. Keep tapping the beat from your own inner clock, then see whether you rush or drag.",
    cs: "Čtyři údery metronomu, pak ticho. Ťukej dál podle vlastních vnitřních hodin a uvidíš, jestli spěcháš, nebo zpomaluješ.",
    fr: "Quatre clics, puis le silence. Continue de taper la pulsation à ton horloge intérieure et vois si tu presses ou si tu traînes.",
  },
  intro: {
    en: "a click counts you in with four beats. tap along. then it goes quiet and you keep tapping at the same speed until the marks run out. five rounds, and the silence gets longer as you go. tap the pad or use the space bar.",
    cs: "metronom ti odpočítá čtyři doby. ťukej s ním. pak zmlkne a ty ťukáš dál ve stejném tempu, dokud nedojdou značky. pět kol, ticho se postupně prodlužuje. ťukej na plochu nebo mezerníkem.",
    fr: "un clic te donne quatre temps. tape avec lui. puis il se tait et tu continues au même tempo, jusqu'à la dernière marque. cinq manches, et le silence s'allonge au fil du jeu. tape sur la zone ou avec la barre d'espace.",
  },
  soundHint: {
    en: "sound on. muted, you can follow the flashing square, just less well.",
    cs: "zapni si zvuk. bez něj se dá řídit blikajícím čtvercem, jen hůř.",
    fr: "mets le son. sans lui, suis le carré qui clignote, en moins précis.",
  },
  noAudio: {
    en: "no sound in this browser. follow the flashing square instead.",
    cs: "v tomhle prohlížeči zvuk nejde. řiď se blikajícím čtvercem.",
    fr: "pas de son dans ce navigateur. suis le carré qui clignote.",
  },
  keysStart: {
    en: "enter starts, space taps",
    cs: "enter spouští, mezerník ťuká",
    fr: "entrée pour lancer, espace pour taper",
  },
  keysNext: { en: "enter for the next one", cs: "enter pro další", fr: "entrée pour la suivante" },
  keysAgain: { en: "enter to play again", cs: "enter hraje znovu", fr: "entrée pour rejouer" },

  // while a round runs
  listen: { en: "listen", cs: "poslouchej", fr: "écoute" },
  along: { en: "tap along", cs: "ťukej s ním", fr: "tape avec lui" },
  keep: { en: "it's gone. keep tapping", cs: "zmlkl. ťukej dál", fr: "il s'est tu. continue" },
  padHint: { en: "tap here or press space", cs: "ťukej sem nebo mezerníkem", fr: "tape ici ou sur espace" },
  padLabel: {
    en: "tap pad. the space bar works too",
    cs: "plocha na ťukání. funguje i mezerník",
    fr: "zone de frappe. la barre d'espace marche aussi",
  },

  // verdicts, for one round and for the whole session
  rush: { en: "you rush by {n}%", cs: "spěcháš o {n}\u00a0%", fr: "tu presses de {n}\u00a0%" },
  drag: { en: "you drag by {n}%", cs: "zpomaluješ o {n}\u00a0%", fr: "tu traînes de {n}\u00a0%" },
  on: { en: "dead on", cs: "držíš tempo", fr: "pile dans le tempo" },
  mixed: {
    en: "off by {n}%, both ways",
    cs: "mimo o {n}\u00a0%, na obě strany",
    fr: "à côté de {n}\u00a0%, dans les deux sens",
  },
  none: { en: "not enough taps to tell", cs: "málo ťuknutí, nedá se říct", fr: "trop peu de frappes pour le dire" },
  roundRush: { en: "rushing by {n}%", cs: "spěcháš o {n}\u00a0%", fr: "tu presses de {n}\u00a0%" },
  roundDrag: { en: "dragging by {n}%", cs: "zpomaluješ o {n}\u00a0%", fr: "tu traînes de {n}\u00a0%" },

  // the numbers under the timeline
  tempos: { en: "click {a} bpm, you {b}", cs: "metronom {a} bpm, ty {b}", fr: "clic {a} bpm, toi {b}" },
  bpm: { en: "{n} bpm", cs: "{n} bpm", fr: "{n} bpm" },
  wobble: { en: "wobble ±{n}\u00a0ms", cs: "kolísání ±{n}\u00a0ms", fr: "flottement ±{n}\u00a0ms" },
  avgWobble: {
    en: "average wobble ±{n}\u00a0ms",
    cs: "průměrné kolísání ±{n}\u00a0ms",
    fr: "flottement moyen ±{n}\u00a0ms",
  },
  missed: { en: "missed beats: {n}", cs: "vynechané doby: {n}", fr: "temps manqués\u00a0: {n}" },
  stopped: { en: "stopped early", cs: "nedohráno", fr: "arrêté avant la fin" },

  // timeline
  click: { en: "click", cs: "metronom", fr: "clic" },
  silence: { en: "silence", cs: "ticho", fr: "silence" },
  legendBeat: { en: "the beat", cs: "doba", fr: "le temps" },
  legendTap: { en: "your taps", cs: "tvoje ťuknutí", fr: "tes frappes" },
  legendDrift: { en: "drift", cs: "odchylka", fr: "écart" },
  timeline: {
    en: "timeline of the round: where the beats fell and where you tapped",
    cs: "časová osa kola: kde byly doby a kde tvoje ťuknutí",
    fr: "frise de la manche : où tombaient les temps et où tu as tapé",
  },

  // results
  best: { en: "best", cs: "rekord", fr: "record" },
  newBest: { en: "new best", cs: "nový rekord", fr: "nouveau record" },
  recap: { en: "round by round", cs: "kolo po kole", fr: "manche par manche" },
} satisfies Record<string, Localized>

export const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
