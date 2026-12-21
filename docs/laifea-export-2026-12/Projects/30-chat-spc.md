---
type: project
source: public/portfolio.json
id: 30
slug: chat-spc
url: https://zenbauhaus.vercel.app/work/30
title: "Chat SPC"
date: "2025 — 2026"
image: /work/chatspc.webp
link: https://chatspc.cz
site_tags: "AI, Data, Web Design"
tags:
  - website
  - project
---

> Project · 2025 — 2026 · **AI, Data, Web Design**
> Live page: https://zenbauhaus.vercel.app/work/30 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/chatspc.webp)

## Summary
<!-- sync:description:en -->
An AI that answers questions about Czech medicines only from the official SÚKL leaflets (SPCs), with a citation on every claim. Every night it checks SÚKL for changed leaflets, converts only the PDFs that changed and republishes them — an ingest I built as two reusable services, a crawler and a PDF parser.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## what it is
a chat that answers drug questions strictly from the SÚKL SPC corpus — **7,000+ leaflets**, no general medical knowledge, no guessing. the model runs a **grounded tool loop** on gemini 2.5 flash: `searchSPC` for full-text, `getSection` to pull a specific section, `recordUnansweredQuery` for coverage telemetry. **every claim carries a `SPC<code> §section` citation**, and the ui checks the code actually came back from a tool before it renders the chip — otherwise it's flagged as unsupported. (it started on 2.5 pro; sixty-second timeouts settled that.)

## the part czech breaks
the hard problems were in retrieval, not the model. czech declines drug names ("zoloftu", "mireny"), but the backend index only matches the nominative, so a declined query returned **zero hits** and the chat wrongly said "not found". i added **declension recovery** (strip case endings, retry, merge), **salt/latin-form expansion** (metoprolol → metoprolol-sukcinát, metoprololi tartras), plus dedup and re-ranking so the same drug across every strength doesn't drown a real match.

## the pipeline
the ingest is two small services i wrote to be reused. a **crawler** you program with declarative JSON recipes (no code execution) checks SÚKL every night and returns only the leaflets that changed. a **PDF parser** turns each one into faithful markdown and html through three tiers — plain text extraction first, OCR for scans, a gemini pass only when both fail. a live SÚKL week went through **70/70 on the cheapest tier** ([and why the cheapest tier has to win](/blog/the-fallback-that-hid-a-missing-tier)). the results publish one post per SPC on a partner platform, with page numbers and section anchors that survive the trip — which took longer than it should have: [the marker the sanitizer ate](/blog/the-marker-the-sanitizer-ate).
<!-- /sync -->

## Links
- [main link](https://chatspc.cz)
- [chatspc.cz](https://chatspc.cz)
