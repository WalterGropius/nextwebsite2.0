---
type: blog
source: public/blogs.json
id: moving-200gb-for-free
slug: moving-200gb-for-free
url: https://zenbauhaus.vercel.app/blog/moving-200gb-for-free
title: "moving 200 gb for free"
date: "2025-10-28"
image: 
site_tags: "engineering, ai"
tags:
  - website
  - blog
---

> Blog · 2025-10-28 · engineering, ai
> Live page: https://zenbauhaus.vercel.app/blog/moving-200gb-for-free · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
316 files, ~200 gb, google drive to bunny.net in one hour of active time and $0 of bandwidth — with google colab as the freight truck and an ai as the builder.
<!-- /sync -->

## Body
<!-- sync:body:en -->
in october a meditation platform needed its media library moved: 316 files, about 200 gb, from google drive to bunny.net. the obvious way is to download everything and re-upload it. on my connection that's a lost weekend and a fried router. i did it in about one hour of active time, for zero bandwidth cost.

## colab as a freight truck

the trick is old but underused: **server-to-server transfer**. google colab sits in a datacenter with a fat pipe to google drive. the files never touch my machine — a python script reads from drive and streams straight to bunny.

## the hybrid router

the library was mixed, and bunny splits media into two purpose-built services. so the script routes by file extension: **videos go to bunny stream** (a two-step api: create the video object, then upload the file into it), **audio goes to bunny storage** (a direct put, folder paths preserved). nested course folders got flattened into sanitized collection names so the api wouldn't choke.

uploads run through a **ThreadPoolExecutor with 8 workers** — not a magic number, just the ceiling before the api rate limits start complaining.

## the runs

run 1: 53 minutes, 289 of 316 files, **92% success**. the failures were transient — http 500s from stream, 400 timeouts from storage. a separate retry script recovered 22 of the 27 on the second pass and the last 5 on the third. **316/316**, no code changes needed. keeping the retry logic in its own script was deliberate: recovery is an operation, not a feature.

## architect and builder

the script went through **five iterations**, and i wrote almost none of them by hand. i did the architecture — the hybrid routing decision, the pre-mortems ("what happens with a nested folder? a duplicate name? a dropped connection mid-file?") — and an ai wrote the code. one habit made the loop fast: when something broke, **give the stack trace, not your theory**. the model debugs evidence better than it debugs my guesses.

the cheapest bandwidth is someone else's datacenter.
<!-- /sync -->

## Related in KB
- [[Meditation App - Bulk Media Upload]]
