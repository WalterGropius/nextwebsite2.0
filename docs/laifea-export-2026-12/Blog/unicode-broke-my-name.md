---
type: blog
source: public/blogs.json
id: unicode-broke-my-name
slug: unicode-broke-my-name
url: https://zenbauhaus.vercel.app/blog/unicode-broke-my-name
title: "unicode broke my name"
date: "2026-06-12"
image: 
site_tags: "craft, unicode"
tags:
  - website
  - blog
---

> Blog · 2026-06-12 · craft, unicode
> Live page: https://zenbauhaus.vercel.app/blog/unicode-broke-my-name · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
A note titled with my own name listed fine and was unreadable through every read path. Two á's that look identical — and aren't.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Laifea has a note literally titled **"The Eliáš Bauer Operating System"** — my own name, my own decision frameworks, the note the product is supposed to teach back to me. It showed up in every list. It was indexed. Search could find it.

And it was unreadable. Every read path — by path, by title, fuzzy — returned `File not found`. The tool that listed the note handed me a path string, I passed that exact string back, and the lookup failed.

## two strings that look identical

The root cause is the kind of bug you can't see, literally. The `á` in Eliáš can be stored two ways: as one precomposed codepoint (NFC, U+00E1), or as `a` plus a combining acute accent (NFD, U+0301). Both render as `á`. Both look the same in a log. They are different byte sequences, and `===` doesn't care how they render.

macOS filenames are NFD. Somewhere along the import path, my titles arrived decomposed; the lookup normalized the query differently — or not at all — and the exact-match comparison failed on strings that were, to every human eye, identical.

## the fix

`normalize('NFC')` on **both sides of every comparison boundary**, placed in the one canonical path helper so every resolver inherits it, plus a one-time backfill normalizing stored paths and titles (and the link table that references them, in the same migration).

## who this actually hits

Not just me. Any user titling notes in Czech, French, Spanish, Vietnamese — any language with accents — could hit a note that lists but never opens. That's a silent data-access failure for a good chunk of the non-English-speaking planet, shipped by a founder whose own name contains the trigger.

There's a dry irony in being a Czech founder whose diacritics break his own product. If your name has an accent, you test unicode by existing.
<!-- /sync -->
