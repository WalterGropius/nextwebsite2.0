---
type: project
source: public/portfolio.json
id: 49
slug: zk-land-registry-dashboard
url: https://zenbauhaus.vercel.app/work/49
title: "ČÚZK Land Registry Dashboard"
date: "2025"
image: /art/stalking/060.webp
link: 
site_tags: "AI, Web Design, Data"
tags:
  - website
  - project
---

> Project · 2025 · **AI, Web Design, Data**
> Live page: https://zenbauhaus.vercel.app/work/49 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/stalking/060.webp)

## Summary
<!-- sync:description:en -->
an ai dashboard sitting on top of the czech land registry's official rest api. instead of clicking through the katastr's forms, you ask a gemini agent in plain language — it has 21 tools wired to parcels, buildings, units and legal proceedings — and it fetches and explains the cadastral data for you. next.js, redis-backed rate limiting and caching so the state api isn't hammered.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## what it is
the czech state runs an official rest api for the land registry (**katastr nemovitostí**) — parcels, buildings, units, ownership proceedings — but it's built for machines, not for someone with a question. i wrapped it in a chat dashboard where a **gemini 2.0 flash** agent, armed with **21 purpose-built tools**, does the lookups.

## how it works
ask something like "find parcel 123/4 in prague" or "what proceedings came in today", and the agent picks the right cadastral endpoints, chains the calls, and hands back a readable answer with structured detail behind it. address autocomplete, buildings-on-a-street, territorial hierarchies (municipality → district → region) — all reachable in language.

## the boring load-bearing bits
because it's fronting a public state api with no guaranteed sla, i built for restraint: **upstash redis** rate limiting (fail-open), tiered caching (parcels 5 min, codebooks 24 h), a `/api/health` endpoint reporting api / ai / redis status, and production security headers. stack is **next.js 15, react 19, typescript, shadcn/ui**, deployed on vercel. the repo is private-licensed.
<!-- /sync -->
