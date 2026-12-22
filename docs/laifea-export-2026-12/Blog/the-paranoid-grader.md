---
type: blog
source: public/blogs.json
id: the-paranoid-grader
slug: the-paranoid-grader
url: https://zenbauhaus.vercel.app/blog/the-paranoid-grader
title: "the paranoid grader"
date: "2026-03-05"
image: 
site_tags: "computer vision, ai"
tags:
  - website
  - blog
---

> Blog · 2026-03-05 · computer vision, ai
> Live page: https://zenbauhaus.vercel.app/blog/the-paranoid-grader · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
a client asked for 100% recall on damaged phones. in a probabilistic system that number doesn't exist — but there is an honest way to say yes.
<!-- /sync -->

## Body
<!-- sync:body:en -->
a phone buyback chain asked me to automate cosmetic grading of used phones: a clerk orbits the device with a store phone in a guided 20-second video scan, and the system returns a grade from a to d. then came the requirement that stops most engineers cold: **100% recall on grade d** — never, ever miss a damaged phone.

## the impossible number

in a probabilistic system, 100% recall doesn't exist. you can push toward it as hard as you like, but you pay in false positives. the honest answer still isn't "no." it's this: 100% is not a model property, it's a **business-logic calibration**. make it policy: **fail safe — when uncertain, default to the worst grade.** any device above the damage-uncertainty threshold becomes a d. the model isn't omniscient; it's paranoid. and the trade is explicit: we swap financial risk (buying a broken phone) for customer friction (insulting the owner of a pristine one).

## the safety valve is the flywheel

the false positives need somewhere to go, so the design includes a **low-friction human override**: the clerk looks at the phone, disagrees, downgrades the d to a b, and records why. every override is a labeled training example. the escape hatch for the impossible requirement doubles as the **data flywheel** that makes the model less paranoid over time.

## ten seconds on retail 4g

second constraint: max 10 seconds from end of capture to result — upload included, on store connectivity. uploading a full video and then thinking about it doesn't fit. so frame selection moves to the edge: the capture app discards blurry frames and picks key angles *during* the 20-second orbit, streaming chunks as it goes. by the time the clerk stops moving, most of the data is already server-side.

## cold start

no labeled dataset exists yet. the plan: **synthetic crack generation** (stable diffusion + controlnet) and a two-model ensemble — a paranoid binary **sieve** (broken / not broken, tuned for extreme recall) in front of a segmentation **grader** that measures scratch depth across the a–c range.

you can't promise 100%. you can promise which direction the system fails in. that's the honest yes.
<!-- /sync -->
