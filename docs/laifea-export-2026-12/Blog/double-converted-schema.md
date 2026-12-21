---
type: blog
source: public/blogs.json
id: double-converted-schema
slug: double-converted-schema
url: https://zenbauhaus.vercel.app/blog/double-converted-schema
title: "every tool shipped an empty schema"
date: "2026-06-21"
image: 
site_tags: "ai, craft"
tags:
  - website
  - blog
---

> Blog · 2026-06-21 · ai, craft
> Live page: https://zenbauhaus.vercel.app/blog/double-converted-schema · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
I live-tested ~30 MCP tools and read 100 production logs. Every tool had been shipping an empty schema — because a converter ran twice.
<!-- /sync -->

## Body
<!-- sync:body:en -->
I spent a day using **Laifea** the way a stranger would: through the MCP surface, live-testing ~30 tools, then reading 100 production logs off Vercel. The result was a tiered bug report — two criticals, four majors, nine minors. Here are the three that taught me something.

## the schema that converted itself to nothing

Every tool reached clients with an empty inputSchema: `{"type":"object"}`. No properties. Clients had to *guess* parameter names — and my logs were full of their wrong guesses.

Root cause: **zodToJsonSchema ran twice**. The registry converted zod → JSON Schema once, correctly. Then the MCP route converted the *result* again. The converter only recognizes zod types via `_def.typeName`; an already-converted plain object matches no branch and falls through to the default — an empty object schema. The fix was one line: pass the already-converted schema through untouched.

Chat worked the whole time, because chat never asks for the schema. The demo lied.

## fails once, then works

Several tools returned an opaque error on the first call and succeeded on the retry. The logs explained it: the serverless WebSocket pool to SpacetimeDB **auto-disconnected after 15 seconds**, so nearly every call paid a cold reconnect, and the retry loop (2s × 3) blew past the gateway budget → 504. The real error was logged as `{}`, because `JSON.stringify` of an Error returns `"{}"` — which is truthy, so the fallback never ran.

## the backlink index nobody fed

`findBacklinks` returned 0, always. The wikilink parser never wrote to the `note_links` table; the feature read from an index nothing populated. Fix plus backfill: **0 → 20,752 rows**.

## the lesson

None of this was visible from inside the app. Every bug lived in the gap between "works when I call it" and "works when a client calls it". Test your tools the way clients actually call them — cold, typed wrong, schema-first.

Your API can work in the demo and lie to every real client. The demo tests your code; only a stranger tests your contract.
<!-- /sync -->

## Related in KB
- [[Laifee]]
- [[Laifea (Exocortex)]]
