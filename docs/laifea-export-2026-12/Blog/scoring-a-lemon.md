---
type: blog
source: public/blogs.json
id: scoring-a-lemon
slug: scoring-a-lemon
url: https://zenbauhaus.vercel.app/blog/scoring-a-lemon
title: "scoring a lemon"
date: "2026-01-20"
image: 
site_tags: "scoring, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-01-20 · scoring, methodology
> Live page: https://zenbauhaus.vercel.app/blog/scoring-a-lemon · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
"Is this flat a lemon?" is a feeling. I turned it into a defensible number: 22 elements, five age bands, category weights, and zero guessed inputs.
<!-- /sync -->

## Body
<!-- sync:body:en -->
In Czechia, roughly **one property in three** sold has a hidden defect, and the seller stays liable for **five years**. Buyers want one answer: is this flat a lemon? The temptation is to let an AI vibe on some photos and emit a grade. I did the opposite.

## a grade you can defend

The score follows the methodology of the **Association of Property Inspectors (AIN)**. It is **deterministic and auditable**, and it **never guesses a missing value**. Give it the same inputs and it returns the same result — for a stated year, so a later recalculation cannot be disputed.

It works element by element. Twenty-two building elements are scored — foundations, load-bearing walls, roof structure, roofing, windows, wiring, plumbing, and so on. Another six (connections, fencing) are **informational only** and never touch the score.

## age becomes a rating

For each element I compute age from the year of its last renovation, then place it into an AIN **lifespan band**, A through E. Foundations are good for well over a century; interior floors age in a decade. Each rating maps to points: **A=100, B=75, C=50, D=25, E=0** — E being critical condition.

The overall number is a **weighted average**. Structure weighs 3, envelope and installations 2 each, interiors and safety 1. A cracked foundation should hurt more than tired paint, and the weights say so.

## risk is a second question

A parallel questionnaire screens **ten risk areas** with branching yes/no logic. A risk only surfaces if the property qualifies — there is a pitched roof, a basement, metal windowsills — **and** a specific defect is detected. No qualifier, no noise.

The methodology is the product. A number nobody can explain is just a vibe wearing a suit.
<!-- /sync -->
