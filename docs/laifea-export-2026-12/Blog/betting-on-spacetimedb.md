---
type: blog
source: public/blogs.json
id: betting-on-spacetimedb
slug: betting-on-spacetimedb
url: https://zenbauhaus.vercel.app/blog/betting-on-spacetimedb
title: "betting the whole stack on spacetimedb"
date: "2026-03-18"
image: 
site_tags: "architecture, ai"
tags:
  - website
  - blog
---

> Blog · 2026-03-18 · architecture, ai
> Live page: https://zenbauhaus.vercel.app/blog/betting-on-spacetimedb · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
I benchmarked Neo4j, designed a GraphQL gateway, and abandoned both for one rule: everything lives in SpacetimeDB.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Before Laifea settled on its architecture, I did the responsible thing twice and almost made two mistakes.

## the seductive benchmarks

First I analyzed **Neo4j** seriously. The numbers were real: a backlink scan went from ~50ms (full table scan) to ~1ms; 2-hop neighbors and shortest paths went from "impossible" to milliseconds; my own analysis warned that the current approach "will hit a wall at ~5000 notes". Then I analyzed a **GraphQL** gateway to replace 55+ REST endpoints.

Both analyses were correct. I abandoned both anyway.

The problem wasn't the databases; it was the *seams*. A graph store next to a vector store next to a relational store means three copies of the truth drifting apart, plus sync jobs, plus a second query language. That drift cost is exactly what I was trying to escape.

## one rule

So Laifea runs on one rule, written at the top of the repo's agent instructions: **everything lives in SpacetimeDB.** No Redis, no pgvector, no queue service, ever. The docs contain a literal "re-point map" translating every banned dependency to its STDB equivalent: rate limits → STDB tables, vectors → native `Array<f32>` columns, queues → cron plus tables. When an audit recommended a hosted Redis for rate limiting, the fix read "banned in this repo, see CLAUDE.md" — and an STDB procedure.

## docs for agents are engineering

The second half of the bet: most of my code is written by AI agents, so the docs are written *for* them, as first-class engineering. The STDB guide has a section literally titled **"HALLUCINATED APIs — DO NOT USE"**, because models keep inventing the same plausible methods. It says BigInt everywhere (`0n`, not `0`), reducers are deterministic (a `Date.now()` inside one was a real bug I fixed), and the architecture doc carries the rule that counts are **mechanical (grep), not aspirational** — 22 tables, ~82 reducers, verifiable.

A dependency you don't add is a migration you never write. And a doc an agent can't hallucinate around is worth more than a test.
<!-- /sync -->

## Related in KB
- [[stdboids]]
