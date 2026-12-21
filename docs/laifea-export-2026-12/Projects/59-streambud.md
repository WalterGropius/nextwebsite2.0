---
type: project
source: public/portfolio.json
id: 59
slug: streambud
url: https://zenbauhaus.vercel.app/work/59
title: "streamBud"
date: "2026"
image: /work/streambud.webp
link: https://streambud.vercel.app
site_tags: "Web Design, Tooling"
tags:
  - website
  - project
---

> Project · 2026 · **Web Design, Tooling**
> Live page: https://zenbauhaus.vercel.app/work/59 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/streambud.webp)

## Summary
<!-- sync:description:en -->
Paste a Spotify link, get the YouTube Music one — or the other way round. The free API most converters relied on was shut down in 2026 and Spotify's own now needs a paid account, so streamBud matches songs itself from open sources. No sign-up, no tracking, no AI; when it can't confirm the exact track it says so and gives a search link instead of a wrong guess.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the problem
a friend sends a Spotify link and you have YouTube Music. the converters that solved this leaned on one free API, and it was shut down in 2026; Spotify's own API now requires a paid Premium account. **streamBud** does the matching itself.

## how it finds the song
1. read the link: Spotify's public embed page gives title, artists and cover; YouTube's official oEmbed gives a video title and channel, which gets cleaned up — `Luis Fonsi - Despacito ft. Daddy Yankee (Official Video)` becomes *Despacito* by *Luis Fonsi, Daddy Yankee*.
2. find it on the other side: ListenBrainz, run by a non-profit, maps songs to Spotify ids, and every candidate is checked against Spotify before it's used, so you don't get the karaoke version.
3. label the answer. **exact link** means the title and artist were verified; **search link** opens the other app already searching.

## numbers and limits
YouTube → Spotify gives an exact link for most songs: **23 of 24** popular songs in testing. Spotify → YouTube Music is a search link out of the box, because YouTube only allows search through an API that needs a key; with a free key it becomes exact. songs and albums work; playlists and podcasts don't.

there is no AI anywhere in it — just text clean-up and word matching, with tests. it's a static page and one small serverless function with no dependencies, and it installs as an app, so on Android it shows up in the share menu.
<!-- /sync -->

## Links
- [main link](https://streambud.vercel.app)
- [try it](https://streambud.vercel.app)
- [source](https://github.com/WalterGropius/streamBud)
