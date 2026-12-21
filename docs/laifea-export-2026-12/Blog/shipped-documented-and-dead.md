---
type: blog
source: public/blogs.json
id: shipped-documented-and-dead
slug: shipped-documented-and-dead
url: https://zenbauhaus.vercel.app/blog/shipped-documented-and-dead
title: "shipped, documented, and dead"
date: "2026-09-09"
image: 
site_tags: "engineering, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-09-09 · engineering, methodology
> Live page: https://zenbauhaus.vercel.app/blog/shipped-documented-and-dead · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Before calling V1 I checked what actually ran. None of 120 CI runs since June was green, and five things I'd shipped and documented were dead — each built from two modules that were correct on their own and didn't fit.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Before calling **Laifea** V1 I asked what was left, and answered the slow way: read every document in the repo — **116** of them, **22,713** lines — and check each claim against the code. Production looked healthy. `/api/health` said `ok`, the database answered in **17 ms**, all twenty crons were green. What wasn't true was that anything had been *checked* since June.

## what was actually running

**120** CI runs sampled since June: **0** green. Actions had been blocked at the account level. Every "CI green" in every merged pull request that quarter was a local run. The audit counted **117** browser tests never run in CI; there were really **342**, and when the gate tried them, not one ran.

And five things built, merged and documented as shipped were dead in the running product. None was a regression. Each had been broken since it was written, and each was the same kind of bug: two modules, each correct on its own, that didn't fit.

## three seams

**Hybrid search was keyword-only.** The fusion read its vector leg with `'results' in semanticResults`. `semanticSearch` returns a bare array, and `'results' in [...]` is `false` — so on every call ever made through the MCP `search` tool, the semantic half contributed nothing. Fixing only that check would have returned rows of `undefined`: the loop read `res.path`, and the producer put it at `res.metadata.path`.

**The always-on star in the file tree could never light up.** The tree looked each row up by vault-relative path; the sidebar built the rows from the full `userId/…` path. Same note, two coordinate systems. The `find` never matched, and the row had no `alwaysOn` field even if it had.

**The local-first mirror never worked in a browser.** The worst one. The mirror is a SQLite cache in a Web Worker, fed over `postMessage`. A structured clone copies data, not prototypes, and the SDK's `Timestamp` exposes its value through a getter on the prototype:

```ts
const micros = value?.microsSinceUnixEpoch; // undefined in the worker
return String(micros ?? value);             // "[object Object]"
```

Every timestamp column held `"[object Object]"`, every decode threw, and the client caught the throw and answered *miss*. A miss falls back to the network trip you'd have made anyway, so nothing failed — the cache was just never a cache. Measured before the fix: **74 notes held, 0 returned**.

Everything around it was green. The conformance suite ran real SQLite-WASM under `tsx`, in one process, where nothing crosses `postMessage`. The browser check built its rows by hand, with `{ microsSinceUnixEpoch: 1n }` — a plain field, which a clone copies fine. The benchmark read bodies by id, a path with no timestamp in it. It surfaced only when the file tree started reading from the mirror, where a miss isn't a lost millisecond but an empty vault.

## the fix

CI came back behind a repository variable, so until the account is fixed a run ends *skipped*, not *failed*. The five red unit suites were cleared — the first **0 failed** on `main` that quarter. The browser suite now runs green: **330 passed, 19 skipped, 0 failed**, serial and parallel.

Search got **21** tests where there were none. They don't mock the producer; they mock what sits below it and let the real one run, so they assert the shape *between* the two modules. The star was fixed at the boundary: one path function, used by both sides. `buildFileTree`, quadratic in folder width, got the ~15-line fix the audit had already written down: **189.6 → 13.2 ms** at 2,500 notes in Chromium.

The mirror now reads timestamps by field name, not by prototype, and a `MIRROR_CODEC_VERSION` sits beside the schema hash: the table shapes never changed, so the hash alone would never have thrown out a cache full of bad cells. The benchmark's number was always real — **0.6–1.0 ms** for a body, against **~42 ms** over a 40 ms-RTT 4G link. Now the app can actually reach it.

## the lesson

Three of the first four were already written down in a document in the same repo. The gap was never knowledge. Nothing turned a finding into a tracked item, and nothing ran the tests that would have caught them.

Unit tests prove modules work; they don't prove modules fit. A benchmark in a friendlier runtime than production measures a different program. And a cache that fails by acting like a miss will never show up on a dashboard.

"Shipped" means the real thing ran end to end, where it actually runs. Anything less is a claim — and a claim nobody re-checks decays.
<!-- /sync -->
