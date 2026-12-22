---
type: project
source: public/portfolio.json
id: 32
slug: homeproof
url: https://zenbauhaus.vercel.app/work/32
title: "HomeProof"
date: "2025 — 2026"
image: /work/homeproof.webp
link: https://homeproof.ai
site_tags: "PropTech, Data, Web Design"
tags:
  - website
  - project
---

> Project · 2025 — 2026 · **PropTech, Data, Web Design**
> Live page: https://zenbauhaus.vercel.app/work/32 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/homeproof.webp)

## Summary
<!-- sync:description:en -->
a czech b2c platform that verifies the technical condition of a property before it changes hands, using the methodology of the association of property inspectors (ain.cz). an owner answers a questionnaire, the app scores 22 building elements plus 10 risk areas, and issues a tamper-evident report with a qr verification link.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the problem
in czechia roughly **1 in 3 sold properties has a hidden defect**, and a seller stays liable for those for **5 years** after the sale — yet almost nobody verifies condition beforehand. homeproof turns that into a document: a seller fills a questionnaire and pays once; a buyer can then unlock the finished report.

## how a property gets scored
two questionnaires, both from the **ain methodology**. the first scores **22 building elements** (foundations, load-bearing walls, roof truss, wiring, plumbing…): each element's age = current year − year of reconstruction, dropped into an **a–e lifespan band** (a=100 … e=0), then a **weighted average** by category (structure ×3, envelope ×2, installations ×2, interiors ×1, safety ×1) gives an overall a–e rating. it's deterministic — missing values are never guessed, they're excluded. **5 critical elements** (foundations, load-bearing, roof truss, electrics, internal sewer) raise a warning flag if they land on d or e, even when the overall score looks fine. the second questionnaire walks **10 risk areas** with branching yes/no logic — a risk only surfaces if the house actually has that element and a defect is detected.

## making the report trustworthy
addresses come from the czech cadastre (cúzk) api. each report gets a **ulid id**, a **sha-256 property hash** (no full address), and an **hmac-sha256 anti-tamper signature** encoded in a **qr code** that points to a public verify page — which confirms the report is genuine, revoked or invalid without ever exposing the owner's name or address. addresses and parcels come through a cache in front of the cadastre api, so a busy day doesn't burn the state quota; brokers can send the questionnaire to a seller and choose who pays. next.js 16, neon postgres, stripe, pdf via pdfmake.
<!-- /sync -->

## Links
- [main link](https://homeproof.ai)
- [homeproof.ai](https://homeproof.ai)
