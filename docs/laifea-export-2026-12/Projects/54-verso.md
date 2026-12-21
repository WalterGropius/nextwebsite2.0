---
type: project
source: public/portfolio.json
id: 54
slug: verso
url: https://zenbauhaus.vercel.app/work/54
title: "VERSO"
date: "2026"
image: /work/verso.webp
link: https://poetryharness.vercel.app
site_tags: "AI, Web Design, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **AI, Web Design, r&d**
> Live page: https://zenbauhaus.vercel.app/work/54 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/verso.webp)

## Summary
<!-- sync:description:en -->
A poetry workbench in English, French and Czech: paste any poem and it maps the scansion, rhyme families and form; compose line by line by choosing among candidates; or carry a poem's rhythm into another language. No model is asked to count — a deterministic prosody engine does the hearing, the model only proposes, and every kept line is a decision you sign. Open source.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the idea
a model can write a line of verse, but ask it to count syllables and it guesses. so **VERSO** splits the job: a deterministic engine hears the poem, a model proposes lines, and you author by choosing — every kept line carries where it came from.

## the engine counts, the model doesn't
the prosody engine is offline and rule-based, one rulebook per language. english leans on the CMU pronouncing dictionary (**134k** words) and picks poetic variants by the poem's own norm. french counts the classical way — the mute e, diérèse, the césure, masculine never rhyming with feminine. czech gets its fixed initial stress, prepositions that take it over, and syllabic r and l (*vlk*, *prst*). on top sit metre fitting, form detection from sonnet to ghazal to rap verse, and a flow map that hears rhyme the way rappers do: runs of vowels across word boundaries.

## the stations
eight stations share the engine. the **Lab** reverse-engineers whatever you paste. the **Loom** composes line by line from candidates, each re-read by the engine and scored against the target skeleton before you see it. **Transpose** keeps a poem's skeleton — line lengths, stresses, rhyme letters — and changes everything else. and inside the Lab, the **Lens** is a generative reading: the model picks from a closed catalogue of glyphs, and the ones that show data are drawn from the engine by line number. it decides what to say, never the facts.

## december: the ear gets something to do
- **every poem can be played.** *pulse* taps the metre and rings the same bell for the same rhyme, so ABAB is something you hear. *beat* lays the verse over a drum loop, with the last stress of the bar on the four.
- the **dojo** is a new station: seven drills cut from the library, from tapping the beats to naming the form. the engine is the referee, and five of them are the same for everybody that day.
- click a line and the **inspector** takes it apart foot by foot, and says in plain words what it does.

## what took longer than it should have
- czech assonance glued an ABAB scheme into AAAA. rhyme lettering now runs in two passes: true rhymes set the scheme, slant rhymes may only join lines left without a partner.
- the stock prompt of the generative-ui library was **17.8k characters** of dashboard rules; a short poetic one replaced it.

the test i liked best: Sonnet 18 carried into czech night-tram rap came back with **10 syllables** in every line, and the engine re-read it as a shakespearean sonnet. without an api key it still works — the engine is local, and composing falls back to a cento drawn from the public-domain library.
<!-- /sync -->

## Links
- [main link](https://poetryharness.vercel.app)
- [try it](https://poetryharness.vercel.app)
- [source](https://github.com/WalterGropius/poetry_harness)
