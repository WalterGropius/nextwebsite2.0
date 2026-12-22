---
type: project
source: public/portfolio.json
id: 79
slug: ramify
url: https://zenbauhaus.vercel.app/work/79
title: "Ramify"
date: "2026"
image: /work/ramify.webp
link: https://ramify-seven.vercel.app
site_tags: "AI, Tooling, Web Design"
tags:
  - website
  - project
---

> Project · 2026 · **AI, Tooling, Web Design**
> Live page: https://zenbauhaus.vercel.app/work/79 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/ramify.webp)

## Summary
<!-- sync:description:en -->
An AI chat that branches. Click any sentence of an answer and a side question opens next to it, while the main thread stays clean. Each branch sends only the messages on its own path. Your key and your conversations are stored only in your browser.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the problem
one question gets an answer, the answer raises four more, and by the tenth message the thread is about something else. every detour stays in the context, and the model reads all of it again each time.

## what it does
- **click any sentence** of an answer and a side thread opens beside it. look at the tree as columns, as a map, or one thread at a time
- a branch sends only the messages on its own path. its siblings stay out of it
- the **context x-ray** shows exactly what is about to be sent, and any part can be switched off
- **fold back** writes what a branch found into its parent, in one to three sentences you can edit first
- paste a numbered list and **triage** ranks the questions and runs the ones that matter side by side
- **distill** reads the whole tree and returns the one to five things the answer hangs on, plus the prompt that would have got there sooner

## no server in the middle
there is no backend and no database. a request goes from the browser straight to the provider: Anthropic, OpenAI, Gemini, OpenRouter, or a model running on your own machine. a stored key can be locked with a passphrase, and the page is only allowed to connect to itself and to the providers. a share link carries the tree inside the address itself, in the part a browser never sends to a server.

everything exports to Markdown, JSON or an Obsidian canvas. next.js 16, react 19. it's a beta.
<!-- /sync -->

## Links
- [main link](https://ramify-seven.vercel.app)
- [try it](https://ramify-seven.vercel.app)

## Media
![Ramify ranking a pasted list of questions](https://zenbauhaus.vercel.app/work/ramify-triage.webp)
*triage: a pasted list, ranked. a test run with a stand-in model*
![Ramify distilling a conversation tree into a few parameters](https://zenbauhaus.vercel.app/work/ramify-distill.webp)
*distill: a whole tree down to what decides it*
