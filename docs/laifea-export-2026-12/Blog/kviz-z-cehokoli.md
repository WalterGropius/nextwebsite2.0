---
type: blog
source: public/blogs.json
id: kviz-z-cehokoli
slug: kviz-z-cehokoli
url: https://zenbauhaus.vercel.app/blog/kviz-z-cehokoli
title: "a quiz from anything"
date: "2026-11-18"
image: 
site_tags: "learning, tools"
tags:
  - website
  - blog
---

> Blog · 2026-11-18 · learning, tools
> Live page: https://zenbauhaus.vercel.app/blog/kviz-z-cehokoli · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
My daughter had a test on mammals and a stack of worksheets. I built a page that turns text, photos or links into a quiz that lives on her device.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Twenty worksheets, each a group of mammals with photos: marsupials, rodents, cats, whales.

Instead of writing questions by hand, the [quiz page](/games/kviz) turns material into a small JSON deck: every fact becomes *term → category* (lynx → carnivores – cats). Questions are generated from that deck procedurally in both directions, so every round is different and the same page works for vocabulary, history dates or anything else.

- Paste text, upload photos of the worksheets or add links; Gemini Flash reads them and returns the deck.
- Decks and best scores stay in the browser, in a library you can reopen, export or import as JSON.
- Picture rounds: photos come from Wikipedia and Wikimedia Commons (free licenses, credited under each photo), never cropped from the worksheet.
- The question wording comes with the deck ("Where does {term} belong?", "What is the Czech for {term}?"), so it reads right for animals, vocabulary or anything else.
- No AI needed for notes: write `Rodents: mouse, beaver` or `dog - pes` and it builds the quiz offline. Any deck can be turned back into notes to fix mistakes.
- An optional sentence steers what the AI focuses on ("only carnivores, test on Friday"). Four levels: easy (3 options), normal, hard (6 options with look-alike wrong answers) and extra hard, where she types the answer and diacritics count.
- Two layers: the material is the deck; on top of it she saves tests as presets ("carnivores by voice", "extra hard, typed, timed"). Each test sets how she answers (buttons, typing or speaking), difficulty, length, timer, which groups and which question types, and keeps its own records.
- She can describe a test in one sentence, typed or spoken ("only the ones that live in water, typed, 10 questions"), and it becomes a preset she can tweak. Speech uses the browser's built-in recognition, so it's free; a spoken answer counts if it names the distinctive word ("I think weasels").
- Optional timer: every round is saved, and the result screen shows new best scores, time records and the last attempts as bars, so she can see herself improve.
- After each round you can drill only the mistakes.

The mammal worksheets are seeded in, ready to play.
<!-- /sync -->
