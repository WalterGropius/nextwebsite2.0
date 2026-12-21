---
type: blog
source: public/blogs.json
id: thirty-one-bytes-a-fish
slug: thirty-one-bytes-a-fish
url: https://zenbauhaus.vercel.app/blog/thirty-one-bytes-a-fish
title: "thirty-one bytes a fish"
date: "2026-12-01"
image: 
site_tags: "simulation, performance"
tags:
  - website
  - blog
---

> Blog · 2026-12-01 · simulation, performance
> Live page: https://zenbauhaus.vercel.app/blog/thirty-one-bytes-a-fish · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
My first flock in a database gave every boid its own row and gave up at about a thousand. The new one stores a whole school as one row, holds 18,000 fish, and stops moving when nobody is looking.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Last year I put a [flock of boids in a database](/blog/boids-on-a-database): one row per boid, twenty updates a second, every browser subscribed to the table. It proved the point and made a poor aquarium. At about **1,000 fish** the tick already took 26 of its 50 milliseconds. At 2,000 it couldn't keep up, and every viewer was pulling **2.1 MB/s**.

At the end of November I rebuilt it as [Tidewatch](/work/40), a kelp reef where every fish still lives in SpacetimeDB.

## where the bytes went

It cost about **1,500 bytes per fish per second**. A position doesn't weigh that much. A row update does: it sends the old row and the new one, and it did that for every fish, twenty times a second. In the browser every one of those rows fired its own callback, so 1,000 fish meant **20,000 callbacks a second**.

It also never stopped. With nobody connected, the module went on writing **14 KB/s** to its commit log, moving fish that nobody was looking at.

## the fix

**One row per school, not per fish.** Each tick inserts a single row into an event table, with the positions of the whole school packed as three 16-bit integers per fish. An event row is only ever inserted, so there is no old copy to send along with it. That alone halves the cost of an update.

**The browser never unpacks it.** The bytes of the row go straight to the graphics card, and the vertex shader draws a curve through the last three positions. The simulation ticks five times a second and the fish still move at the frame rate of the screen.

**Nobody watching, nothing moving.** A hidden tab drops its subscription. When the last viewer is gone, the tick deletes its own row from the schedule and the reef goes to sleep.

## the numbers

| | a row per fish | a row per school |
| --- | --- | --- |
| bytes per fish per second | ~1,500 | **31** |
| 2,000 fish, one viewer | 2.1 MB/s | **68 KB/s** |
| most fish at a steady tick | ~1,000 | **18,000** |
| row callbacks a second | 20,000 | **30** |
| commit log, nobody connected | 14 KB/s | **0** |

Two clients next to each other got **174 of 174** frames identical to the byte.

The new tick is slower on purpose, five a second instead of twenty, so it has 200 milliseconds to work with. At 18,000 fish it uses 56 to 70 of them.

I measured all of this on a local database with one client connected. The hosted one and a real graphics card weren't part of the test.

## what it costs

Between ticks the simulation keeps its state in the module's memory, and SpacetimeDB doesn't promise that memory will still be there. So it is treated as a cache: checked against the database on every tick, saved every five seconds. If it goes, the reef loses up to five seconds of swimming. For fish that's fine. For anything with money in it, it wouldn't be.

## the lesson

A row per fish is how you'd draw it on a whiteboard. But nobody ever asks this database for one fish. Every reader wants the whole school, every time, so that is what a row should hold.
<!-- /sync -->
