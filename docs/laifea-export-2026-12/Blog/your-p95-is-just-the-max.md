---
type: blog
source: public/blogs.json
id: your-p95-is-just-the-max
slug: your-p95-is-just-the-max
url: https://zenbauhaus.vercel.app/blog/your-p95-is-just-the-max
title: "your p95 is just the max"
date: "2026-09-04"
image: 
site_tags: "engineering, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-09-04 · engineering, methodology
> Live page: https://zenbauhaus.vercel.app/blog/your-p95-is-just-the-max · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
A background job got slower every run and reported success every run, until a 209-second call took a neighbour down. The budget meant to catch it was broken too: over 19 samples, p95 is just the max.
<!-- /sync -->

## Body
<!-- sync:body:en -->
In late August a click on Auto-tag in **Laifea** produced a **209-second** `updateNoteGraphDataAdmin` reducer call. SpacetimeDB killed it with `aborted (budget)`, and it took a `swarm-dispatch` job on the same shared instance down with it. The crash wasn't the strange part. Every run on the way there had succeeded.

## green from every angle

Every earlier run came back **200** and the health endpoint stayed green. The watchers I've added since would have agreed: an outcome log says `ok`, a heartbeat pings on time. The only signal was a growing duration, and nothing watched durations.

The cause was one loop. `sweepAutoTags` called `autoTagNote` for every note, and `autoTagNote` fetched its note by path and then called `invalidateVaultCache`. Each iteration threw away the cache the next one needed, so the sweep turned into roughly **one full vault load per note**. The right shape already existed — `bulkAutoTagUntagged` reads metadata once, runs with bounded concurrency and invalidates once at the end — and the sweep now delegates to it.

The same week had a sibling. Every cron in the app had answered a clean **200** for weeks while `CRON_SECRET` was unset. Vercel only attaches the bearer token when that variable exists, the auth check fails closed, so no handler body ever ran. The only symptom was a graph that stayed empty.

A 200 says a request got an answer. Not that work happened, and not how long it's starting to take.

## nineteen samples, one max

The issue for duration budgets asked for the obvious rule — alert when a run takes longer than **p95 × 2**. It sounds like statistics. At this sample size it isn't.

Each job keeps only its last **20** runs — the table is pruned on every write, because one job alone adds **720** rows a day. The run being judged can't be part of its own baseline, so the baseline is at most **19** runs.

Nearest-rank p95 sorts the samples and takes the one at position 0.95 × n, rounded up. For 19 samples that's 18.05, rounded up to 19 — the last one, the largest. Below 20 samples the top 5% is narrower than a single sample, so rounding up always lands on the max. I checked every n from 1 to 19: same answer each time.

So "p95 × 2" really meant "twice the worst run on record". Two consequences:

- A job that keeps doubling — 10 s, 20 s, 40 s, 80 s, 160 s — never trips, because no run is ever more than twice the previous worst. That's the shape of the curve that ended at 209 seconds.
- Once a 209-second run is on record, the next budget is 418 s, clamped to the 300-s ceiling. A repeat of the incident reads as healthy.

## the fix

```
budget = clamp(median of prior successful runs × 3, 60 s, 300 s)
```

The median of 19 samples is a real statistic, and one outlier can't move it. Three times the median lands about where two times a true p95 would. The **60 s** floor keeps a job with a 200 ms median from paging on one slow connection. The **300 s** ceiling is the platform's own `maxDuration` — past that, Vercel has already killed the run. Failed runs (their duration is the timeout) and skipped runs (zero) stay out of the baseline.

A run over budget is `slow`, and `slow` turns `/api/health` into a **503** naming the job, its duration and its budget — for **12 hours**, so one slow monthly run can't hold the endpoint red for a month. A job that went quiet or never ran is a 503 too: silence is now a state, not the absence of one. And the playbook for a quiet cron opens with one question: is `CRON_SECRET` set in production?

## the numbers

Replaying the curve from the tests — five runs at 10 s, then 20, 40, 80, 160:

- **p95 × 2:** 80 s meets an 80-s budget, 160 s a 160-s one. Never over; every run `ok`.
- **median × 3:** the median stays at 10 s, so the budget sits on the 60-s floor. **80 s** is `slow`; so is 160 s.
- **the incident:** 209 s against 60 s is `slow`. So is its repeat — ten 10-s runs and one 209 still have a median of 10 s.

## the lesson

Every watcher has a blind spot: an uptime check can't see what doesn't change the status code, a heartbeat can't see a job that runs and does nothing useful, an error-rate panel can't see one bad run. A job that succeeds while eating its whole time budget is invisible to all three. Pick watchers whose blind spots don't overlap.

A 200 measures that a handler returned, not that work happened. And before you put a percentile in an alert, do the maths at the sample size you actually keep: over 19 samples, p95 is just the max wearing a lab coat.
<!-- /sync -->
