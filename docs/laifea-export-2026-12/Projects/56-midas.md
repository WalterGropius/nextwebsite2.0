---
type: project
source: public/portfolio.json
id: 56
slug: midas
url: https://zenbauhaus.vercel.app/work/56
title: "MIDAS"
date: "2026"
image: /work/midas.webp
link: https://github.com/WalterGropius/midas
site_tags: "AI, Data, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **AI, Data, r&d**
> Live page: https://zenbauhaus.vercel.app/work/56 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/midas.webp)

## Summary
<!-- sync:description:en -->
An open-source, self-hosted harness for trading prediction markets with a swarm of models — built on the premise that most live LLM trading has lost money. Fast reflexes read every headline, a swarm forecasts blind to the price, and a deterministic rulebook no prompt can change decides the bet. Paper trading by default; real money sits behind a triple gate. No track record yet, and it says so.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the premise
live LLM trading experiments have mostly lost money, and the one rigorous positive result i found came from better rules, not better forecasts. so **MIDAS** — Mapbound Independent Decision Agent Swarm — is a disciplined harness first: it exists to find out honestly whether an edge is there before any capital is risked.

## three timescales
- **milliseconds:** small decision models fire typed, calibrated reflexes over every headline × market pair — relevant? which way? how urgent?
- **seconds:** a swarm of six forecasters works **blind to the market price**; their answers are pooled by formula, never by another model, and a supervisor resolves disagreements with search, an adversarial critic and a groundedness check.
- **minutes to hours:** resolved markets teach — graph memory, a keep-or-revert ratchet on the forecasters, lessons credited only by ground truth.

## the money rules are code
sizing is quarter-Kelly against a fresh order book, capped per market, per cluster and in total, with circuit breakers and a kill switch. those limits live in code that no prompt, agent or evolution step can touch. live trading needs three things at once: an environment flag, a per-session admin approval, and a readiness gate — at least **300 resolved forecasts**, a Brier score below the market's, and paper profit whose 95% interval sits above zero.

## december: making the paper record honest
paper trading flatters. most of the december work was taking the flattery out.
- profit is counted after entry fees
- a resting paper order fills only when real trades have worked through the queue in front of it
- the readiness gate counts **one observation per market**, not one per forecast, and wants a Brier advantage that is statistically significant
- the calibrator stays off until **150 markets** have resolved
- one signal gives one decision, so a retried task can't order twice

`npm run report` prints the record for each strategy. there's also a research plane for equities, built from supplier links in SEC filings. it only watches.

## what took longer than it should have
- an end-to-end run lost a fill's cash debit: two writers read, modified and wrote the same balance from the client. fills are now booked inside a database reducer.
- a reflex model that skipped a question was read as a 50% answer, which was enough to clear a firing threshold.

status: v0.1, paper trading end to end, no real-money results. all state lives in SpacetimeDB — **31 tables** — so the engine can be killed and resume from the tables. the repo carries a two-minute motion-graphic explainer whose scenario model runs MIDAS's own sizing code, labelled as a scenario, not a track record.
<!-- /sync -->

## Links
- [main link](https://github.com/WalterGropius/midas)
- [source](https://github.com/WalterGropius/midas)
- [the 2-minute explainer](https://github.com/WalterGropius/midas/tree/main/docs/explainer)

## Media
![MIDAS — the loop, a still from the explainer](https://zenbauhaus.vercel.app/work/midas-loop.webp)
*the loop, from the explainer: news in, calibrated bets out — and only resolved markets are allowed to teach.*
