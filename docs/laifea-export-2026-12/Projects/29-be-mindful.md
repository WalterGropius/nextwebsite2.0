---
type: project
source: public/portfolio.json
id: 29
slug: be-mindful
url: https://zenbauhaus.vercel.app/work/29
title: "Be Mindful"
date: "2025 — 2026"
image: /work/be-mindful.webp
link: https://www.bemindful.cz
site_tags: "Web Design, Wellbeing, AI"
tags:
  - website
  - project
---

> Project · 2025 — 2026 · **Web Design, Wellbeing, AI**
> Live page: https://zenbauhaus.vercel.app/work/29 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/be-mindful.webp)

## Summary
<!-- sync:description:en -->
A course and membership app for a mindfulness school, plus the bemindful.cz site that sells it. People take guided video courses, sit with a timer that keeps ringing on a locked phone, and practise together in cohort chats — and since September 2026, workplace teams get their own edition from the same deployment.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## what it is
a content platform that lets one mindfulness school deliver structured practice at a few levels of depth. content is organised as **courses → folders → videos**, plus a categorised **audio meditation library** with its own player, a meditation timer, per-course community chat with threaded replies, and a blog. progress is gamified — daily **streaks**, total practice minutes, lifetime stats.

## the tiers
the platform is tiered by commitment: **Foundations** (the first lesson plays straight away, with no e-mail asked), a full-library **membership**, a cohort-based **8-week course** with workbooks, and **company runs** for workplace teams. since **September 2026** the business edition is a second app on the same deployment — the request's host decides which one you get.

## the timer that had to survive a locked phone
the meditation timer used to ring its gongs from a JavaScript interval, and a locked phone suspends those — no gong, no end bell, minutes missing from the totals. now the whole sitting is rendered as one in-memory **FLAC** from an encoder written by hand, played through a single audio element, because media playback is the one thing a phone keeps alive when the screen goes dark. a silent block costs **13 bytes** instead of 8 KB, so an hour of sitting is about half a megabyte instead of a 300 MB WAV ([the full story](/blog/the-timer-became-a-recording)).

## the school runs it
there's a real admin behind it: a **tus-based video uploader wired to bunny.net** for streaming, full control over courses, folders, videos, audio and documents, and manual membership overrides — so the school manages its own catalogue without me in the loop. images are optimised in-house now (3.25 MB → 478 KB on a typical upload). an **ai advisor on google gemini** answers practice questions in context. next.js 16 / react 19, neon postgres via prisma, stripe, native czech + english, installable as a pwa — and most of the 300-odd commits came straight from the school's own feedback lists.
<!-- /sync -->

## Links
- [main link](https://www.bemindful.cz)
- [the app](https://app.bemindful.cz)
- [bemindful.cz](https://www.bemindful.cz)

## Media
![Be Mindful app home screen](https://zenbauhaus.vercel.app/work/be-mindful-app.webp)
*The app home — minutes tracked, courses, timer, audio, and the AI guide.*

## Related in KB
- [[Meditation App - Bulk Media Upload]]
