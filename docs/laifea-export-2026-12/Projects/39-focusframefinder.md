---
type: project
source: public/portfolio.json
id: 39
slug: focusframefinder
url: https://zenbauhaus.vercel.app/work/39
title: "FocusFrameFinder"
date: "2023"
image: /art/surfaces/140.webp
link: https://radiancefields.com/focusframefinder-auto-culls-blurry-images-for-nerf-datasets
site_tags: "3D, Python, Tooling"
tags:
  - website
  - project
---

> Project · 2023 · **3D, Python, Tooling**
> Live page: https://zenbauhaus.vercel.app/work/39 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/surfaces/140.webp)

## Summary
<!-- sync:description:en -->
A small python tool that weeds blurry frames out of image sequences before they poison a 3D reconstruction. In 2023 it was featured on RadianceFields, the hub of the gaussian-splatting community, and picked up 43 stars. I built it with an AI pair long before that had a name.
<!-- /sync -->

## Details
<!-- sync:body:en -->
a small python tool i wrote to weed blurry frames out of image sequences before they poison a 3D reconstruction. it got **written up on [RadianceFields](https://radiancefields.com)** — the hub for the gaussian-splatting / NeRF community — and picked up a few dozen stars.

## the problem
capture a video, split it into frames, feed them to a photogrammetry or **NeRF** pipeline, and a handful of motion-blurred frames quietly wreck the whole reconstruction. finding them by eye across hundreds of images is miserable.

## how it works
it runs the classic **variance of Laplacian** as a focus measure: a sharp frame has high-frequency detail and a high variance; a blurry one goes flat. rank every frame, quarantine the fuzziest, and hand the pipeline only sharp input. one dependency, a few seconds, cleaner splats.

nothing clever — just the boring, reliable filter nobody wants to run by hand, packaged so you don't have to.

## 2023, before it had a name
this was 2023. nobody was vibecoding yet, and i was afraid to admit i hadn't hand-written every line. i was already working the way i work now: describe, review, test, ship. back then i was an agentic engineer and just didn't have the word for it.
<!-- /sync -->

## Links
- [main link](https://radiancefields.com/focusframefinder-auto-culls-blurry-images-for-nerf-datasets)
