---
type: blog
source: public/blogs.json
id: measuring-gemini-cache
slug: measuring-gemini-cache
url: https://zenbauhaus.vercel.app/blog/measuring-gemini-cache
title: "measuring gemini's invisible cache"
date: "2026-02-10"
image: 
site_tags: "ai, economics"
tags:
  - website
  - blog
---

> Blog · 2026-02-10 · ai, economics
> Live page: https://zenbauhaus.vercel.app/blog/measuring-gemini-cache · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
The docs said 1024 tokens. My probes said ~2250. The whole pricing page rests on the difference.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Gemini quietly discounts input tokens by 75% when your prompt shares a **byte-stable prefix** with a previous request. No cache API, no configuration — the prefix just has to be identical down to the byte. For a product that sends the same big system prompt thousands of times a day, that discount *is* the unit economics.

So I measured it.

## the docs were optimistic

The documentation said the cacheable prefix threshold was 1024 tokens. My probe script — send a fixed prefix, vary the tail, read `cachedContentTokenCount` back — measured the real threshold on flash-lite at **~2250 tokens**, and higher still (~2500–4K) on the bigger flash models. Some models don't implicitly cache at all. Below the real threshold you get nothing, whatever the docs promise.

## the rules that fell out

Everything else follows from "byte-stable prefix":

- the **static system prompt is a module constant**. Nothing interpolated. Ever.
- all dynamic state — date, user, vault stats — goes in the **user message**, after the stable prefix.
- **tool declarations keep stable order** (`Object.values()` preserves insertion order; sorting or a Set breaks the bytes).
- a greppable log line — `[cache] route=… cached=… hit=%` — on every AI route.
- a **CI gate that fails when cached=0**, so a prompt change that breaks the prefix can't merge.

And one line in the launch runbook: *a sudden drop to 0% means someone interpolated a date into a system prompt.* Ask me how I know.

## why it matters

On the $4 tier, a heavy user sends ~1,500 messages a month. At full input price that user is a loss. At **~80% cache hit** they cost ~$1.50 and the tier works. The margin of the entire pricing page rests on a discount Gemini never itemizes and that one careless template string can silently switch off.

A cache you can't measure is a discount you don't get.
<!-- /sync -->

## Related in KB
- [[Laifee]]
