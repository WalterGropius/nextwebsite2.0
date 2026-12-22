---
type: blog
source: public/blogs.json
id: the-cache-nobody-read
slug: the-cache-nobody-read
url: https://zenbauhaus.vercel.app/blog/the-cache-nobody-read
title: "the cache nobody read"
date: "2026-12-21"
image: 
site_tags: "engineering, performance"
tags:
  - website
  - blog
---

> Blog · 2026-12-21 · engineering, performance
> Live page: https://zenbauhaus.vercel.app/blog/the-cache-nobody-read · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
skia's production build ran out of memory on a 16 GB machine. Part of the reason was a build cache, written from scratch every time and thrown away with the machine. Without it the peak drops from 13 GB to between 10 and 11.
<!-- /sync -->

## Body
<!-- sync:body:en -->
The docs said skia's production build needs a 6 GB heap. On 21 December it had one and still didn't finish. TypeScript ran out of memory after about three minutes, on a machine with 16 GB.

The open issue had two peaks in it, 11.5 and 11.8 GB, both measured some other way. So the first job was a measurement anyone could repeat.

## what was measured

A script starts the build and, every 500 ms, adds up the memory of the whole process tree: Next, the type checker it spawns, the static-page workers, the loaders. Shared pages count once, so the total is what the machine really holds. Every sample is tagged with the phase the build log last announced.

- compile: **12.07 GB**
- type-check: **13.08 GB**, then out of heap

The second number is two programs at once. Turbopack was still holding 8.45 GB while `tsc` started up beside it.

## what was holding it

Next 16.4 keeps a build cache on disk, and it is on by default. To be able to write one, Turbopack tracks dependencies through the whole build, and that costs memory. At the end it spent **32.6 seconds** writing **1.8 GB** to disk.

A cache pays when somebody reads it. On Vercel somebody does: it is restored between deploys, and a warm compile takes **59 seconds** and **6.05 GB**. But skia is also built in agent sessions and in CI, each on a clean checkout that usually builds once and is then deleted. Those builds paid for the cache every time and almost never read it.

## the fix

```js
turbopackFileSystemCacheForBuild: process.env.VERCEL === '1'
```

The heap went from 6,144 to 8,192 MB, and the docs now ask for a machine with 12 GB.

## the numbers

- compile: 12.07 → **9.83 GB**, and 3.3 → **2.2 minutes**
- whole build: 13.08 GB and a crash → **11.01 GB** and **9.85 GB**, two runs, both passing

The gap between those two runs is the same overlap. In one, Turbopack had let go of its memory before the type checker grew. In the other it hadn't. You size a machine for the worse one.

Two obvious ideas did nothing. Turning off input source maps gave 9.70 GB, which is inside the noise, and would have made stack traces worse. Fewer static-page workers wouldn't matter either: that phase peaks at 4.6 GB, nowhere near the top.

Eight gigabytes is still out of reach, because the type checker alone needs seven. And on a laptop every rebuild is now a cold 2.2 minutes. That is the price.

## the lesson

A default is somebody else's guess about how you build. This one guesses that you'll build again on the same disk. We mostly don't, and it took measuring phase by phase to notice that we were paying for it.
<!-- /sync -->
