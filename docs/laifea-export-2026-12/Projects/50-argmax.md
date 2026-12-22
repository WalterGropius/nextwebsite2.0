---
type: project
source: public/portfolio.json
id: 50
slug: argmax
url: https://zenbauhaus.vercel.app/work/50
title: "ARGMAX"
date: "2026"
image: /work/argmax.webp
link: https://waltergropius.github.io/argmax/play/
site_tags: "Game Design, AI, Multiplayer, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **Game Design, AI, Multiplayer, r&d**
> Live page: https://zenbauhaus.vercel.app/work/50 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/argmax.webp)

## Summary
<!-- sync:description:en -->
A strategy game where you don't give orders — you write the function your units maximize. One integer-only C# simulation runs on the SpacetimeDB server, in the Unity client and in an ML training gym, and produces the same state hash on all of them. A 28-level campaign teaches the rule language one word at a time. Open source, playable in the browser.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the idea
in most strategy games you click units around. in **ARGMAX** you don't command anything: you write the objective — a small rule language — and every unit picks, each tick, the action that maximizes it. the game is about writing good functions, so the campaign is really a course: **28 levels** that introduce the language one word at a time.

## one simulation, three homes
the simulation is a single **integer-only C#** library. the same code runs as a **SpacetimeDB** server module (the authority in multiplayer), inside the **Unity** client, and in an **ML-Agents** training gym. no floats anywhere, so it's bit-for-bit deterministic: the same match produces the same state hash on every host — checked on four machines. replays are just the inputs.

## two things that took longer than they should have
- a golden-hash test that changed with test order. cached enemy programs were keyed by a packed `seed ⊕ (id≪1)`, and two different seeds collided — on a server running many matches that would have silently broken replays.
- the server module runs on a runtime roughly **70× slower** than native, and a tick took ~130 ms against a 100 ms budget. profiling showed the simulation itself, not I/O; lookup tables and hoisting per-unit work brought the tick to ~**20 ms**.

both are [on the blog](/blog/one-hash-four-hosts). an AI commander built on a small fast model also plays it: **300 decisions, 0 failures** in testing. MIT-licensed.
<!-- /sync -->

## Links
- [main link](https://waltergropius.github.io/argmax/play/)
- [play it](https://waltergropius.github.io/argmax/play/)
- [source](https://github.com/WalterGropius/argmax)
