---
type: blog
source: public/blogs.json
id: the-grid-that-grew-after-it-drew
slug: the-grid-that-grew-after-it-drew
url: https://zenbauhaus.vercel.app/blog/the-grid-that-grew-after-it-drew
title: "the grid that grew after it drew"
date: "2026-12-21"
image: 
site_tags: "craft, performance"
tags:
  - website
  - blog
---

> Blog · 2026-12-21 · craft, performance
> Live page: https://zenbauhaus.vercel.app/blog/the-grid-that-grew-after-it-drew · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
On a phone, skia's Home drew its tiles and then pushed them apart: 810 px became 1,147. The layout-shift score called it fine. A blunter check didn't.
<!-- /sync -->

## Body
<!-- sync:body:en -->
On a phone, skia's Home drew its grid of tiles and, a second or so later, pushed it apart. At 390 px wide the grid went from **810 to 1,147 px** tall, while somebody might already be reaching for a tile.

The layout-shift score for that was **0.018**. Anything under 0.1 counts as good, so by the usual metric there was nothing to fix. What caught it was a blunter check: open a space, let it draw, and after that nothing may move.

## first cause: a device that remembers nothing

The headline figures and a row of numbers under them only draw once the notes have arrived. Home did keep room for them, at the height the device remembered from last time.

On a first visit there is no last time. The grid drew, and then about 75 px of figures and 238 px of numbers turned up, plus the gaps between them. That is the missing **337 px**.

So the only person who saw it was somebody opening the app for the first time. Everyone who works on it has a device that remembers.

**The fix:** a device with no memory waits, and draws the grid once the numbers are known. The wait is capped at 6 seconds. Once the grid is on screen, nothing takes it away again, even if the notes turn up late.

## second cause: a floor that was too low

On later visits the numbers row held at least 150 px. On a phone it wraps into two rows and needs more than that, so it grew as well, only less.

Now the device remembers the settled height and holds it while the row loads. The height is measured from the tiles' own list, not from the box that is being held open. Otherwise the box would be measuring itself, and it could only ever get taller.

## the numbers

- the same check failed before the change and passes after it
- 45 tests around it pass, four of them new
- all of that is one run, one width, one browser, on a development build

The last line matters as much as the first two. The production build and the app's other spaces still have to go through the same check. In the same pass I had a hydration error on the wide layout looked into. Reading the code turned up nothing, so it stays open, with the command for a 200-run loop written next to it.

## the lesson

Reserved space is a memory, and a new visitor doesn't have one. Your own machine will never show you the first visit again, so it needs a test that starts with nothing.
<!-- /sync -->
