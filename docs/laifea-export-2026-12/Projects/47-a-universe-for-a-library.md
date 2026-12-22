---
type: project
source: public/portfolio.json
id: 47
slug: a-universe-for-a-library
url: https://zenbauhaus.vercel.app/work/47
title: "A Universe for a Library"
date: "2025"
image: /art/surfaces/220.webp
link: 
site_tags: "3D, r&d, AI"
tags:
  - website
  - project
---

> Project · 2025 · **3D, r&d, AI**
> Live page: https://zenbauhaus.vercel.app/work/47 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/art/surfaces/220.webp)

## Summary
<!-- sync:description:en -->
1,347 books from a library's collection, scattered through 3D space by meaning instead of shelf, so related titles cluster into constellations you can fly through. Built as a kiosk for the library floor: every session draws 500 of them, and the universe resets after 30 seconds idle.
<!-- /sync -->

## Details
<!-- sync:body:en -->
A library catalogue is a list. **A universe for a library** turns it into a place.

## meaning as coordinates
every book's annotation becomes a point in 3D, placed so that books *about* similar things end up near each other — the layout is a map of ideas, not a call number. hover a star, read the annotation, follow the link straight into the library's catalogue.

## the boring part that made it beautiful
**1,347 annotated books** and **3,113 distinct tags** merged at runtime stuttered on every hover and click. so i precompute: a build step matches coordinates to annotations and links and bakes one **enriched-data.json** (~1.2MB), killing all runtime overhead. the visualization stays silky because the thinking already happened offline.

## built for the floor, not the web
it runs as a kiosk: each session shows a random **500** of the books plus a welcome book, and after **30 seconds** without a touch the universe resets for the next person.

it's a small piece with a simple thesis: a collection you can *fly through* invites a different kind of browsing than a list you scroll — you discover by proximity, not by search.
<!-- /sync -->
