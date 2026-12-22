---
type: project
source: public/portfolio.json
id: 55
slug: recurjev
url: https://zenbauhaus.vercel.app/work/55
title: "RECURJEV"
date: "2026"
image: /work/recurjev.webp
link: 
site_tags: "AI, Game Design, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **AI, Game Design, r&d**
> Live page: https://zenbauhaus.vercel.app/work/55 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/recurjev.webp)

## Summary
<!-- sync:description:en -->
A descent through worlds that dream each other. One model invents a world — its law, its lore, a handful of thoughts; a second model that cannot write, only choose, decides which thoughts become canon, where they sit on screen and which child world to enter. The interface assembles itself from those decisions, and deep enough the descent folds back into its own beginning.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the idea
"an LLM creates. Jev chooses. neither is the author; the loop is." the **Dreamer** (Gemini) invents a stratum: a law, some lore, 6–9 candidate thoughts and three seeds of child worlds. the **Chooser** (Jev, a decision model — it can't write, only decide) judges it: which thoughts become canon, where each goes in the interface, which child world it wants to enter, and how self-aware the world has become.

## an interface made of decisions
the screen is not designed per world. it is assembled from the Chooser's verdicts out of a small catalogue of parts, over a raymarched abyss grown from the world's own parameters. you can wager on which world Jev will pick, read the thoughts it refused, and force a refused one to become the next world's law. when Jev judges a world to be looping, the next one is the root seen from inside.

## what took longer than it should have
- letting the decision model compose the layout directly dropped content or stopped early. asking it plain editorial questions and assembling the layout deterministically worked.
- its confidences aren't comparable from item to item, so canon is a ranking with a quota — keep 3–5 of 6–9 — otherwise nothing is ever refused and there are no ghosts to read.

built in one session in september 2026. in a two-cycle autopilot run Jev judged depth six to be looping, and the second cycle ended on a world that rediscovered the root's name. it also runs without a key, on seeded twins of both minds.
<!-- /sync -->
