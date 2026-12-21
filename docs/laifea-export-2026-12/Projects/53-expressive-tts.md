---
type: project
source: public/portfolio.json
id: 53
slug: expressive-tts
url: https://zenbauhaus.vercel.app/work/53
title: "Expressive TTS"
date: "2026"
image: /art/surfaces/080.webp
link: https://github.com/WalterGropius/tts
site_tags: "AI, Python, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **AI, Python, r&d**
> Live page: https://zenbauhaus.vercel.app/work/53 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/surfaces/080.webp)

## Summary
<!-- sync:description:en -->
A text-to-speech API that runs on a CPU fast enough for live conversation, so an app can keep its own language model and drop the hosted realtime voice. Kokoro-82M supplies the voice; a layer on top adds emotion, laughs and breathing — applied to the half of the style vector that carries timing and pitch, so the speaker stays the same while the delivery changes.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the gap
the expressive open speech models are autoregressive and far too slow on a CPU; the fast ones are flat. Kokoro-82M is fast — the question was whether a flat model could be made to *perform*.

## where the delivery lives
kokoro conditions every voice on a style vector. swapping its halves between voices showed the split: one half carries **who** is speaking, the other **how** — timing and pitch. emotion is applied to the second half only, so an angry line is still the same person.

## the rest is craft
breaths are generated as shaped noise, because the model voices a written breath as a vowel. laughs are hand-written phoneme strings, so they come out in the speaker's own voice. pitch shifts are one resample instead of a time-stretch per chunk.

## numbers
~**440 ms** to first audio and about **0.22× realtime** on four CPU cores, streamed over a websocket. the quantised int8 model, which should have been the fast one, ran *slower than playback* — [measured, not assumed](/blog/int8-was-slower-than-real-time). 18 emotions, 26 cues, 54 voices, 8 languages, 134 tests.
<!-- /sync -->

## Links
- [main link](https://github.com/WalterGropius/tts)
- [source](https://github.com/WalterGropius/tts)
