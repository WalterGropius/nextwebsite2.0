---
type: blog
source: public/blogs.json
id: a-typed-line-is-an-edit
slug: a-typed-line-is-an-edit
url: https://zenbauhaus.vercel.app/blog/a-typed-line-is-an-edit
title: "a typed line is an edit"
date: "2026-09-30"
image: 
site_tags: "ai, performance"
tags:
  - website
  - blog
---

> Blog · 2026-09-30 · ai, performance
> Live page: https://zenbauhaus.vercel.app/blog/a-typed-line-is-an-edit · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Typing "make it about sleep" into Laifea's home took 27 seconds, because the model rewrote every card to change a few — and any card it forgot was deleted. The wait and the data loss had one cause.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Laifea's home screen is generative: you type a line like "make it about sleep" into a bar and the home rearranges itself around it. That took **27.0 s**. Nothing was slow to *start* — the spinner was up within 30 ms — it was slow to *finish*, and the network log put all of it inside one model call.

## what broke

A script typed ten representative lines into a real browser against the real model and timed each one. The bad ones were the lines that reached the composer:

- "make it about sleep": **27.0 s**
- "I want to focus on my thesis this week": **26.6 s** — and one earlier run ended in a 500 after **39.8 s**
- "hide the calendar": **11.1 s**, and **9 rows came back as 1**

Database reads, the quota check and the write took under 100 ms together. Everything else was the model.

## what was actually wrong

Four things inside the call; three of them were the same thing.

**It rewrote the whole home.** The home is one card per saved surface — **44** of them (a *body* in the code). A line changed about six. The model wrote all 44 out again anyway: about **3.5k output tokens** per line.

**It thought by default.** One failing call in the server log shows **3,514 reasoning tokens** and no answer. The model spent its budget deliberating, returned nothing, and the route turned that into a 500 no client could read.

**The prompt carried the whole catalog.** **78k characters**, **55k** of them the action catalog — about two hundred actions — for a screen whose cards press none of them.

**It deleted by forgetting.** The prompt introduced what was on screen with: reuse a key and that body morphs; *"drop one and it leaves"*. So a card the model didn't re-emit was a card it had removed. "hide the calendar" lost every row but the pinned one.

The odd part: the home's design record already said a turn is a patch against what's on screen. But that patch was what the server sent the browser; the model was still asked for the entire document. The latency, the token cost and the data loss had one cause — the contract made the model the author of the whole home when I'd asked for a change to it.

## the fix

The model now answers with an edit:

```ts
reweigh?: { key, mass, temperature }[]  // every body not named stays as it is
add?:     Body[]                         // at most four
remove?:  string[]                       // only keys the person's words ask to take away
```

The server lays it onto the home on screen and runs the same pipeline as before — validation, repair, pins, the database's own refusals. What an edit *can't* say is most of the design. It has no member for a pin, a title, a reference or a void, so those refusals can't happen. And it can't remove a card unless the sentence both *names* it and *says to take something away*. Naming alone isn't enough: the calendar's title is "This week", so "focus on my thesis this week" would have hidden it.

Around it: minimal thinking, a **20 s** deadline, and a failure with a name — a 503 with `retryable: true` and a Try again button. The edit prompt keeps the rules word for word and drops the action list: **19.7k characters**, a quarter of the old one.

Some lines get no model at all. "hide the calendar" is now a write to one list, with an Undo. The old whole-home path stays as the retry, with one new rule: a card the answer forgot comes back, quieter, unless the line named it.

## the numbers

Same ten lines, same script, same model:

- "make it about sleep": **27.0 s → 2.4 s**
- "focus on my thesis this week": **26.6 s → 4.1 s**
- "hide the calendar": **11.1 s, 9 rows → 1** became **75 ms, 9 rows stay 9**

The model's share is now **1.7–4 s**, read off a `Server-Timing` header; everything else together is under 100 ms. The edit contract cut the output from 3.5k tokens to a few hundred — most of the 27 s. Minimal thinking removed the 40-second tail. The smaller prompt and parallel reads took the rest.

The cost: an edit is less free than a rewrite. A model that could once say "show me three things and nothing else" can now only reweigh, add a few cards and remove what the sentence names. That's the point.

## the lesson

When you ask a model to change a document, ask for an edit, not a rewrite. A rewrite turns every part you didn't want changed into something the model has to remember to copy — you pay for it in tokens and seconds, and whatever it forgets is gone.

Omission must never mean deletion. If forgetting is a way to delete, the model will eventually delete.
<!-- /sync -->
