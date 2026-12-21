---
type: blog
source: public/blogs.json
id: a-food-grade-you-can-open
slug: a-food-grade-you-can-open
url: https://zenbauhaus.vercel.app/blog/a-food-grade-you-can-open
title: "a food grade you can open"
date: "2026-06-05"
image: 
site_tags: "scoring, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-06-05 · scoring, methodology
> Live page: https://zenbauhaus.vercel.app/blog/a-food-grade-you-can-open · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
One number for a food product, from a photo. But every percent of it is a weighted, inspectable dimension — and I removed the one that pretended to be universal.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Point a camera at a food label, get a single **0–100%** grade in the hero header, like a film rating. Easy to consume. The whole design fight was making that one number honest enough to open up and argue with.

## pure functions, no black box

The AI does one job: read the photo into structured JSON — nutrition, ingredients, certificates, origin. Every score after that is a **pure client-side function**. No network calls during scoring, same input always the same output. If a user disputes the grade, I can walk them through each step.

## six dimensions, each normalized

Nutri-Score, NOVA processing level, additive risk, allergens, bio status, sustainability — each is first normalized to 0–100 on its own scale. Nutri-Score A becomes 100, E becomes 0. NOVA 1 is 100, NOVA 4 is 0. Non-organic gets **40, not 0**, because being non-organic is normal, not a crime.

## the weight I removed

The overall number is a **weighted composite**. Nutri-Score and NOVA carry **30% each** — processing level is a strong health predictor. Additives 18%, bio 12%, sustainability 10%.

Allergens used to weigh 15%. I **took it out**. A product containing milk is excellent for most people and dangerous for a few; that is a personal sensitivity, not a universal quality of the food. Folding it into one grade would punish good food for the wrong reason. Allergens stay — as their own informational section, never in the number.

When a dimension is missing — no nutrition panel, no Nutri-Score — it drops out and the remaining weights **redistribute proportionally**. The grade stays honest about what it actually knew.

A transparent number beats a confident one. You can argue with transparency.
<!-- /sync -->
