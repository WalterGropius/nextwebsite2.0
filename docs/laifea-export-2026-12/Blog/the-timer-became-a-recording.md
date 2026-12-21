---
type: blog
source: public/blogs.json
id: the-timer-became-a-recording
slug: the-timer-became-a-recording
url: https://zenbauhaus.vercel.app/blog/the-timer-became-a-recording
title: "the timer became a recording"
date: "2026-10-07"
image: 
site_tags: "craft, architecture"
tags:
  - website
  - blog
---

> Blog · 2026-10-07 · craft, architecture
> Live page: https://zenbauhaus.vercel.app/blog/the-timer-became-a-recording · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
My meditation timer rang its gongs with setInterval, and a locked phone stops setInterval. So the whole sitting became one hand-written FLAC file, where a block of silence costs 13 bytes instead of 8 KB.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Be Mindful is the course and membership app I build for a mindfulness school. On a phone it runs as a home-screen web app, and its meditation timer rings a gong at the start, at every interval and at the end. In September the report came in: once the phone locks, the interval gongs never sound, and neither does the one at the end. The sitting didn't make it into the minute totals either.

## the clock was right

The gongs were rung by `setInterval(tick, 250)` on the page. The countdown was even careful, computed from a fixed end timestamp so a throttled tab couldn't drift. The clock was right. There was just nothing awake to ring the bell.

A locked phone suspends the page's JavaScript outright. A hidden or minimised desktop window throttles its timers, and on some machines freezes them. When the page woke after the end, `remaining` was already 0, the interval branch never ran, and all you got was one late end bell. Recording had its own hole: the `visibilitychange` flush reported the stretch so far and cleared the running mark, leaving the completion nothing to report.

## become the media

A phone keeps exactly one thing going on a locked screen: media playback. So the timer stopped keeping time and became a recording. On Start, the app renders the whole sitting in memory as one audio file — silence, with the gong mixed in at the opening, at every interval, and struck three times at the end so it can't be taken for one more interval. One hidden `<audio>` element plays it. The gongs land on time because they're on the media timeline, not the page's clock.

Plain `<audio>` only: iOS suspends an `AudioContext` on lock, so Web Audio is used only to decode the gong. The sitting is now wall-clock based and mirrored to `localStorage`, and each report claims only unreported seconds, so the end is saved exactly once.

## flac, written by hand

WAV is the obvious format and a dead end: an hour of 44.1 kHz, 16-bit mono is **317.5 MB**. FLAC stores silence almost for free, so I wrote the encoder in TypeScript and implemented only what the timer needs: mono, 16-bit, 44.1 kHz, fixed 4096-sample blocks, CONSTANT subframes for silence, a FIXED predictor with Rice coding for the gong. **482 lines**, no dependencies.

A silent block is a 4-byte frame header, a frame number (3 bytes for most of an hour), a CRC-8, a 3-byte subframe that says "0, constant", and a CRC-16: **13 bytes**. The same 4096 samples in WAV take **8,192**. Run over the real gong sample:

- one hour of silence: **0.50 MB**, ~38,760 frames
- one gong (14 s kept from a 21 s recording): **~270 KB**
- an hour with a gong every ten minutes and the triple close: **2.65 MB**

The price is a cue grid of 4096 samples, about **93 ms**. Nobody hears that in a gong.

## the fix that didn't arrive

It shipped, and the app for individuals still went silent on lock, while the business edition, on the same code and the same deployment, didn't. The likeliest difference was age. iOS resumes a home-screen web app for days instead of reloading it, and Vercel's skew protection (asset URLs carry `?dpl=`) answers an open app from the deployment it was first loaded from. So that phone was most likely still running the timer from before the fix.

So `/api/deployment` now says which build is live. When the installed app comes back after **10+ minutes** away, it compares and reloads — never while anything plays, a sitting is on the clock or something typed is unsent, and only once per deployment.

## the icon that wasn't loaded yet

Last report: no artwork on the business app's lock screen. WebKit only hands the lock screen an image it has already loaded, and starts loading it when the metadata is set — at the tap that starts playback, moments before the screen locks. The service worker precached only the individuals' icons, so the business ones came from the network at exactly that moment. Now both sets are precached, players preload their artwork on mount, and the metadata is set again once a late icon arrives.

## the lesson

None of the three was a bug in the page. Each time the platform did exactly what it says: suspend the page, keep the media, resume the old build, use the image it has.

When the screen locks, the only clock still running belongs to the media player — so whatever has to happen on time has to be part of the media. And an installed web app isn't a tab; it's a client you shipped, and it will keep running an old build for days unless you ask it which one it's on.
<!-- /sync -->
