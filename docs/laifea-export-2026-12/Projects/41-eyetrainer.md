---
type: project
source: public/portfolio.json
id: 41
slug: eyetrainer
url: https://zenbauhaus.vercel.app/work/41
title: "eyetrainer"
date: "2023"
image: /art/surfaces/180.webp
link: 
site_tags: "Python, Game Design, Color"
tags:
  - website
  - project
---

> Project · 2023 · **Python, Game Design, Color**
> Live page: https://zenbauhaus.vercel.app/work/41 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/surfaces/180.webp)

## Summary
<!-- sync:description:en -->
a little collection of pygame mini-games for training the eye — the kind of perception that painters, colourists and photographers rely on but rarely drill. each game hammers one skill: guessing aspect ratios, spotting hue shifts, reading saturation, matching mixed colours. built for myself, kept simple.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## why
visual judgement is trainable, but nobody drills it deliberately. i wanted a batch of tiny exercises that isolate one perceptual skill at a time and give instant feedback, the way a musician practises intervals.

## the games
five small **pygame** scripts, each a self-contained round:

- **aspect ratio guesser** — read the proportions of a rectangle by eye
- **complementary color change** — name the complement of a shown colour
- **hue shift hunt** — catch a subtle shift in hue
- **saturation detective** — judge how saturated a swatch is
- **virtual paint palette** — mix primaries to hit a target colour

## the shape of it
deliberately unglamorous: run a script, follow the on-screen prompt, get scored. no accounts, no backend, no ceremony — the point is the reps. it fits the same instinct as the rest of my work, tools i actually want to use, built small enough to finish.

## where it lives now
the first version was built in unreal blueprints, tuned for speed and difficulty, and lost with the computer it lived on. the pygame scripts were the second attempt. the third runs in the browser, in typescript, right on this site: [the eye trainer](/games). proportion takes its answer as a fraction, the colour drills tighten every time you get one right, and the paint palette finally keeps score.
<!-- /sync -->

## Links
- [play it in the browser](/games)
- [python source](https://github.com/WalterGropius/eyetrainer-python)
