---
type: blog
source: public/blogs.json
id: one-hash-four-hosts
slug: one-hash-four-hosts
url: https://zenbauhaus.vercel.app/blog/one-hash-four-hosts
title: "one hash, four hosts"
date: "2026-10-14"
image: 
site_tags: "simulation, performance"
tags:
  - website
  - blog
---

> Blog · 2026-10-14 · simulation, performance
> Live page: https://zenbauhaus.vercel.app/blog/one-hash-four-hosts · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
ARGMAX runs one C# simulation on its server, client and training gym, and all of them must agree on the state hash to the bit. Two things tested that: a cache key two seeds could share, and a server runtime roughly 70× slower than native.
<!-- /sync -->

## Body
<!-- sync:body:en -->
ARGMAX is a strategy game where you don't command units — you write the function they maximize. One integer-only C# simulation runs in three places: the SpacetimeDB server module, the Unity client and the ML-Agents training gym. A replay is a seed plus a command log, and a leaderboard row exists only because the server re-ran the submission itself. So the state hash isn't a debugging aid. It's the contract.

The release ([playable in the browser](https://waltergropius.github.io/argmax/play/), MIT) keeps it on four runtimes: seed 42 after 300 ticks is `4987065449793598049` on native .NET, Unity's Mono, SpacetimeDB on my machine and SpacetimeDB maincloud. Two things tested it on the way: a cache, and the slowest of those runtimes.

## two seeds, one cache key

First, the golden test for that seed-42 match started returning different hashes depending on which tests had already run in the same process. Same seed, same inputs, different world. Integer maths, hashed randomness, sorted iteration: nothing inside the simulation could know what ran before it. So something outside it did.

Feral units (the Noise) run programs generated from the match seed, cached under a single number: `seed ⊕ (id ≪ 1)`. That's a hash of two values pretending to be a key. 34 XOR 42 is 8, and two feral ids that differ by 4, shifted left by one, also differ by 8. So seed 34's feral program 4 and seed 42's feral program 0 shared a slot, and a test that warmed the cache with seed 34 handed match 42 another match's program.

34 wasn't unlucky. Under the old key, seven of the seeds from 1 to 47 collide with 42 somewhere. In a test run that's a flaky hash. On a server hosting many matches in one wasm instance, it would have silently broken real replays, visible only as a replay that didn't match.

The fix is the key:

```csharp
var key = (seed, id);   // was: seed ⊕ (id ≪ 1)
```

The cache is now a dictionary keyed by the full `(seed, id)` pair, behind a lock, cleared once it passes 256 entries. The regression test, `Matches_do_not_influence_each_other`, hashes a seed-42 match, generates every feral program for seeds **1–47**, then hashes seed 42 again. The two must be equal.

## a 100 ms tick on a 70× slower runtime

Same code everywhere also means the same code on the slowest runtime. The server ticks at 10 Hz, so stepping every unit, writing the changed rows, emitting effect events and hashing the state all share **100 ms**. C# SpacetimeDB modules run on the .NET wasm interpreter, roughly **70× slower** than native for this workload. The first measured server tick, at 280 units, cost about **130 ms**. The game couldn't keep up with itself.

A server tick is also row writes, effect events and a hash, so I profiled the simulation separately from the I/O. Most of the time was the simulation. Every unit scores **9** candidate tiles over **13** features, every tick, and work that costs nothing natively adds up when every instruction is interpreted.

## out of the inner loop

The fixes went into the shared code, not the server:

- a precomputed per-cell table of the nine step targets replaced method calls in BFS and movement;
- gradient fields are cached until their sources change: the scrap field waits for the bitmask of non-empty scrap nodes to change, a beacon's field for the beacon to move;
- per-unit invariants left the nine-candidate loop: vector lengths, one 64-bit noise hash sliced into nine 5-bit draws, and a 25-bit mask of allies in the 5×5 window, so separation per candidate is one AND and a popcount.

Those field caches are the feral cache done right: they live inside each match's World and are keyed on exactly what they're computed from.

## the numbers

- simulation alone, inside wasm: **145 ms → 13 ms** per tick, about **11×**
- full server tick (rows, effects, hash): **≈130 ms → ≈20 ms** at 250–280 units
- native headless, for tournaments and the gym: **≈23–29k ticks/s**

Shared code, so every host got faster, not just the server. What's left is the interpreter itself, which still caps units per match; ahead-of-time compilation would lift it.

## the lesson

The integer maths was never the problem. Determinism is a property of everything the simulation can reach, and a process-wide cache is within reach. A golden test only catches that kind of leak when it shares a process with other work. So add one that does it on purpose.

On a slow runtime, profile before you guess. The cost wasn't in the writes around the tick; it was in the loop.

A hashed composite key is a lossy key. A cache is state, and the contract covers it too.
<!-- /sync -->
