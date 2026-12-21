---
type: project
source: public/portfolio.json
id: 80
slug: digisky
url: https://zenbauhaus.vercel.app/work/80
title: "digisky"
date: "2026"
image: /work/digisky.webp
link: https://github.com/WalterGropius/digisky
site_tags: "Web Design, Color, Tooling, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **Web Design, Color, Tooling, r&d**
> Live page: https://zenbauhaus.vercel.app/work/80 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/digisky.webp)

## Summary
<!-- sync:description:en -->
One colour mode instead of light and dark: the sky. The interface takes its colours from the sun's height, the season and the weather where the visitor is, and after sunset it takes the blue out. Open source.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the idea
light mode and dark mode are two guesses about what it's like outside. **digisky** goes and looks. it works out where the sun and the moon are for a place and a minute, reads the weather, and turns that into a painted sky plus a set of colours for the interface on top of it. every text colour is checked for contrast against the background it actually sits on.

## the lamp it comes from
before this there was a lamp with two channels: white for the day, amber for the night. no RGB, because blue and green light at night are the problem. its schedule runs here too. sleep is **sunset plus 43 minutes**, held between nine and ten in the evening. after sunset a filter takes out the blue and most of the green, until the page sits on an amber between **1,050 and 2,000 K**.

## how to use it
one line of css, a small script, or a json file. all three come from the same engine, plain typescript with no dom and with tests around it. the timeline at the bottom of the demo drags through a whole day.

the sun and the moon are computed on the device, the weather comes from Open-Meteo. the precise location is used only when somebody asks for it, is rounded to about a kilometre before it goes to the weather and place-name services, and never reaches digisky's own server.
<!-- /sync -->

## Links
- [main link](https://github.com/WalterGropius/digisky)
- [source](https://github.com/WalterGropius/digisky)

## Media
![digisky at night, in amber](https://zenbauhaus.vercel.app/work/digisky-night.webp)
*the same page at a quarter past eight on a December evening in Prague*
![digisky at midday, in blue](https://zenbauhaus.vercel.app/work/digisky-midday.webp)
*and at noon*
