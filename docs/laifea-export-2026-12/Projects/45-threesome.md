---
type: project
source: public/portfolio.json
id: 45
slug: threesome
url: https://zenbauhaus.vercel.app/work/45
title: "Threesome"
date: "2025 — 2026"
image: /art/weird/130.webp
link: 
site_tags: "r&d, AI, Web Design"
tags:
  - website
  - project
---

> Project · 2025 — 2026 · **r&d, AI, Web Design**
> Live page: https://zenbauhaus.vercel.app/work/45 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/weird/130.webp)

## Summary
<!-- sync:description:en -->
The till, stockroom and cash book for two second-hand shops in Prague — the thing that finally killed the spreadsheet. One photo gets an item catalogued and priced by Gemini, a barcode gun or the phone camera rings it up, and blind rack scans show what walked out. Most of this year's work came straight from the staff's bug sheets.
<!-- /sync -->

## Details
<!-- sync:body:en -->
Second-hand retail at volume lives and dies on **intake speed** and **shrinkage**. Threesome replaces the spreadsheet with a real-time database that keeps both honest.

## intake at flow-state speed
an associate photographs an item; `/api/analyze-item` reads its barcode with **zxing-wasm**, then asks **Gemini** to categorise it, pull colour/condition, and suggest a price. no barcode? the model reads the label text instead, with manual override. one photo → a priced, catalogued item in seconds. (when Google retired the model version it was pinned to, analysis started returning 404s overnight — it now follows the flash alias.)

## shifts and cash integrity
nothing touches the POS without an open **shift**. selling runs off physical scanners or the camera; discounts are fenced; a line paid several ways is stored as **one row per payment**, crowns and euros alike. at clock-out the counted drawer is checked against opening count + cash sales − payouts, so a discrepancy surfaces that evening instead of vanishing.

## reconciliation by blind scan
instead of asking *what should be on this rack*, associates scan everything that **is** there into an inventory session; the system diffs against expected stock and turns the gap into **discrepancies** for a manager to chase.

## a year on the shop floor
two rounds of staff bug sheets reshaped it: gift vouchers, split payments, cash reports, a camera that survives an hour-long inventory ([every scan reset the clock](/blog/every-scan-reset-the-clock)). production builds now apply their own database migrations and refuse destructive SQL. Next.js 16, React 19, Neon Postgres + Drizzle, Vercel Blob. built for two Prague shops, used every day.
<!-- /sync -->
