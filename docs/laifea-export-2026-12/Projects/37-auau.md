---
type: project
source: public/portfolio.json
id: 37
slug: auau
url: https://zenbauhaus.vercel.app/work/37
title: "AuAu"
date: "2025 — 2026"
image: /work/auau.webp
link: https://au-au.app
site_tags: "AI, Health, Web Design"
tags:
  - website
  - project
---

> Project · 2025 — 2026 · **AI, Health, Web Design**
> Live page: https://zenbauhaus.vercel.app/work/37 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/auau.webp)

## Summary
<!-- sync:description:en -->
an ai companion that translates medical reports into plain language — you photograph a report, it extracts the text and gemini explains the diagnosis and treatment in human terms, then a 24/7 chat answers follow-ups in context. built on the idea that everyone has the right to understand their own health.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## what it is
au au takes a medical report you barely understand and makes it readable. you **photograph or upload** the document, multimodal **gemini 2.5 flash** extracts the text and auto-titles it, then rewrites the terminology into plain language — what the diagnosis means, what the treatment does. a **24/7 chat** answers follow-ups with your reports as context, and it knows when to stop and point you to a real doctor. it is explicitly a comprehension tool, not a diagnostic one.

## organised around you
reports live on a **visual timeline** grouped by month, each with an at-a-glance summary. a health profile holds chronic conditions, allergies, current medication and emergency contacts, so answers can be personalised.

## sharing without leaking
sharing runs on **cryptographic tokens**: you generate a secure link to send a report to a doctor or family member, and you can see who opened it and how many times. built on next.js 15, typescript, gemini via the ai sdk, postgres (neon) with drizzle, and google oauth. czech-language, responsive, with native apps on the roadmap.

## a year in
subscriptions through stripe, and **family profiles** — a parent can keep a child's reports, with consent rules for minors. before any photo reaches the model, plain deterministic checks reject what isn't a document: at least **900 px**, a Laplacian sharpness of **100** or more, an edge density of **8 %** or more, then a score for whether the text looks medical at all. the cheapest AI call is the one a blurry photo of a cat never makes.
<!-- /sync -->

## Links
- [main link](https://au-au.app)
