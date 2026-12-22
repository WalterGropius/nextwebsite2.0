---
type: blog
source: public/blogs.json
id: agents-that-ship
slug: agents-that-ship
url: https://zenbauhaus.vercel.app/blog/agents-that-ship
title: "agents that ship"
date: "2026-03-22"
image: 
site_tags: "ai, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-03-22 · ai, methodology
> Live page: https://zenbauhaus.vercel.app/blog/agents-that-ship · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
An agent worth running isn't smart — it's stubborn.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Most demos of LLM agents show the model writing a poem about its plan and then doing the wrong thing. The error isn't that the model is dumb. The error is that the **harness around the model** has no spine.

A useful agent loop looks like this:

```
goal:   describe what done looks like, in one sentence.
plan:   propose 3-7 steps.
loop:
  pick the next step.
  run a tool.
  inspect the result.
  if the result advances the goal: continue.
  if not: replan from the new state.
  if the same failure repeats twice: abort that branch.
```

Notice what's missing: the model never gets to declare victory unilaterally. It also never gets to ramble. Every loop iteration costs a tool call, which costs a measurable thing — money, time, latency — and produces a measurable thing — a state change.

## three failure modes

Most agent harnesses fail one of these three ways:

1. **Confidence ≠ progress.** The model insists the task is done; the tool log says nothing changed. The harness must trust the log, not the model.
2. **Loop without check.** The model retries the same broken call ten times in a row. The harness must detect repeated failure and break out.
3. **Single-tool tunnel vision.** The model only knows about one tool, so it tries to solve everything with that tool. Give it three or four well-named tools and the failure rate halves.

The model is a creative writer. The harness is the editor. If you publish the creative writer's first draft you publish nonsense; if you publish what the editor signs off on you publish a deliverable.

## what to copy

Take the loop above and the three failure modes. Don't add anything. The most boring agent that *ships* will outperform the most interesting agent that *doesn't*. We learned this with humans long before we tried it with models.
<!-- /sync -->

## Related in KB
- [[Laifee]]
