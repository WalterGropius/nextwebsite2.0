---
type: project
source: public/portfolio.json
id: 40
slug: tidewatch
url: https://zenbauhaus.vercel.app/work/40
title: "Tidewatch"
date: "2026"
image: /work/tidewatch.webp
link: https://stdboids.vercel.app
site_tags: "r&d, Real-time, Multiplayer"
tags:
  - website
  - project
---

> Project · 2026 · **r&d, Real-time, Multiplayer**
> Live page: https://zenbauhaus.vercel.app/work/40 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/tidewatch.webp)

## Summary
<!-- sync:description:en -->
a shared kelp reef where every fish is simulated inside a spacetimedb database and streamed to everyone watching. it began as stdboids, a flock with one row per boid that gave up at about a thousand. the rebuild holds 18,000 fish, and sleeps when nobody is there.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the reef
open it and you're one keeper among however many are there. feed the fish, lure them, scare them, hatch more, call a shark. everybody sees the same reef, because there is only one, and it lives in the database: the fish, the food, the sharks and the pearls all move in **one transaction per tick**.

## what changed
the first version wrote one row per boid, twenty times a second. this one writes **one row per school**, and its bytes go to the graphics card without being unpacked. a fish went from about 1,500 bytes a second to **31**. a hidden tab stops its stream, and with nobody watching the reef writes nothing at all. the whole story is in [thirty-one bytes a fish](/blog/thirty-one-bytes-a-fish).

the look owes a lot to [Abyssal Garden](https://github.com/Noniv/abyssal-garden).

## how it started: stdboids
boids is the canonical flocking algorithm — separation, alignment, cohesion, three rules and emergent swarm behaviour. the twist here isn't the maths, it's the topology: instead of running the simulation locally i pushed the whole thing onto **spacetimedb**, a database you write to with transactional reducers and read from with live subscriptions.

## how it's wired
the flock's positions and velocities are **tables**. the step function that nudges every agent is a **scheduled reducer** that ticks every **50 ms** (20 Hz) — deterministic and transactional. reducers can't call `Math.random`, so randomness comes from a 64-bit LCG whose seed lives in a state row. clients don't compute the flock; they **subscribe** to the tables and render whatever the server says. add a second client and it sees the identical swarm, live.

## a small ecology
predators move at **1.5×** boid speed and starve after ten minutes without food; boids expire after five minutes, food after one. any visitor can take over a single boid and steer it through the flock.

## why bother
i wanted to feel where the line is between "game loop" and "shared database" when the authoritative state is a single hosted module. it's an experiment more than a product — the interesting part is that multiplayer, persistence and the sim all collapse into one server-side source of truth, with no bespoke netcode on my side.
<!-- /sync -->

## Links
- [main link](https://stdboids.vercel.app)
- [dive in](https://stdboids.vercel.app)
