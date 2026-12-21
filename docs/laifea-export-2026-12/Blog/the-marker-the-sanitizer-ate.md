---
type: blog
source: public/blogs.json
id: the-marker-the-sanitizer-ate
slug: the-marker-the-sanitizer-ate
url: https://zenbauhaus.vercel.app/blog/the-marker-the-sanitizer-ate
title: "the marker the sanitizer ate"
date: "2026-07-04"
image: 
site_tags: "rag, data"
tags:
  - website
  - blog
---

> Blog · 2026-07-04 · rag, data
> Live page: https://zenbauhaus.vercel.app/blog/the-marker-the-sanitizer-ate · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Every ChatSPC citation was silently dead: the publishing platform's sanitizer drops any element carrying a data-* attribute, including the marker that tied a search hit to its leaflet. Trittico went from 1 unopenable hit to 4/4.
<!-- /sync -->

## Body
<!-- sync:body:en -->
ChatSPC answers questions about Czech drug leaflets — the SPCs published by SÚKL — and every claim carries a clickable `SPC<number> §<section>` citation that opens the source at the right section. In production, those links were dead: search returned hits, and the app could not open the leaflet behind any of them. It looked like a brand-search edge case. It was every citation.

## a fix for the wrong bug

The first symptom was narrow. Searching `trittico` returned **1** collapsed, unopenable hit where there are four registrations. So I fixed what I could see: stopped merging hits by title, added a slug-based fallback for brand searches. Then I checked against live data, and every hit, brand or not, still came back `resolvable: false`.

## what the platform did with my marker

The leaflets don't live in our database. They are posts on the partner CMS, and its search returns a slug, a title, a snippet, tags and a score. No post id, no SPC code. So the code had to ride inside the text. At ingest, each body started with

```html
<p data-spc="SPC234369">SPC234369</p>
```

and the chat tool read the code back out of the snippet.

The publishing platform's ingest sanitizer drops any element carrying a `data-*` attribute — not the attribute, the whole element, text included — and re-serialises the body to Markdown. Uploads went through. Nothing logged an error. The marker simply never existed on the other side.

The same sanitizer had eaten the `<section data-page="N">` wrappers around each PDF page, so every section's page range was null. And on the way back, our own read path ran the stored Markdown through an HTML-to-Markdown converter again, which escaped the headings: the leaflet split into zero sections and the citation view came up empty.

## make it look like content

The fix was to stop hiding anything in markup:

- The marker became `<p>SPC234369</p>`: no attributes, first in the body. Section splitting starts at the first heading, so the reader never sees it. Search does.
- Page wrappers are baked into plain alphanumeric sentinels, `CHATSPCPAGEMARK{N}ENDMARK`, before upload, and turned back into page numbers on read.
- A full-corpus re-sync to put the new marker into every post.
- A `slug → code` lookup file with **7,276** entries, built from one bulk read of the platform's feed. The snippet is centred on the matched term, so an ingredient search (`atorvastatin`) that hits a brand with a different name (*Atorstad*) matches deep in §2, and a marker at the top falls outside the window. The slug is always there. Without the file, the app falls back to the snippet alone.

The re-sync had its own trap. The platform honours the `title` in the payload on update. An earlier run of the same script, whose title regex didn't match, had fallen back to `title = code` and renamed **228 posts** to their SPC code. A full-corpus re-sync was the ideal way to do that again, everywhere at once.

Now every update reads the post's current title and sends it back unchanged. If that read fails, the post is skipped. A skipped post waits for the next run; a renamed one is wrong for every reader.

## the numbers

On live data after the re-sync:

- `trittico`: **1** collapsed, unopenable hit → **4/4** resolvable
- `sortis`: **4/4**
- `paralen`: **11/12**
- `atorvastatin`: **85/100**; the misses are passing mentions in other leaflets

Sections with page numbers: **28/28** for pemetrexed and sortis, **22/28** for trittico.

## the lesson

The marker was valid HTML, the upload returned success, and nothing anywhere logged an error. The bug lived in a pipeline I don't own, and I had been checking what I sent instead of what came back.

When someone else's platform is your source of truth, its sanitizer is part of your schema. Anything that has to survive the round trip should look like plain content, and the only check that counts is reading it back through the path the app uses.
<!-- /sync -->
