---
type: blog
source: public/blogs.json
id: grounded-or-silent
slug: grounded-or-silent
url: https://zenbauhaus.vercel.app/blog/grounded-or-silent
title: "grounded or silent"
date: "2026-04-11"
image: 
site_tags: "ai, rag"
tags:
  - website
  - blog
---

> Blog · 2026-04-11 · ai, rag
> Live page: https://zenbauhaus.vercel.app/blog/grounded-or-silent · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
A RAG system over Czech drug leaflets where a hallucination is a safety issue. Every claim carries its source section — or the app refuses to say it.
<!-- /sync -->

## Body
<!-- sync:body:en -->
ChatSPC answers questions over Czech **SÚKL** drug leaflets — the SPC, the summary of product characteristics. In this domain a confident wrong answer is not embarrassing, it is dangerous. So the whole design bends toward one rule: **answer only from what a tool retrieved**, no general medical knowledge, no guessing.

## citations you can verify

Every claim carries a `SPC<number> §<section>` tag. The UI turns it into a clickable chip — but first it **checks that the model actually received that code from a tool**. If the code never came back from retrieval, it is flagged as **unsupported** rather than shown as a source. A citation the system cannot trace is worse than no citation.

## the hard part was Czech, not the model

Most of the early failures lived in retrieval, not in the LLM. Czech **declines names**: a user asking about "Zoloftu" or "Mireny" hit a full-text index that only matches the nominative, got **zero results**, and the chat declared the drug "not found." The fix strips case endings back to the stem and re-ranks, letting the real nominative match win.

Then the salt forms. Compositions list **metoprolol-sukcinát**, not bare metoprolol, so a naive query misses half the equivalents. And a genuine bug: a strict cap on a retrieval parameter **threw** on a value the model chose, crashing the whole turn into an empty reply. Now it clamps instead of throwing.

## honest about the ceiling

When a drug is truly outside the corpus, the answer is "not here" — explained, not invented. The known limit is recall: the full-text backend caps results, so a product whose brand name differs from its active ingredient can slip past. The real fix is a **structured active-ingredient index**, and I say so in the docs.

Refusing to answer is a feature. In this domain it might be the most important one.
<!-- /sync -->
