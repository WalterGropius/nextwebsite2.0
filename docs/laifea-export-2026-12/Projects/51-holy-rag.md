---
type: project
source: public/portfolio.json
id: 51
slug: holy-rag
url: https://zenbauhaus.vercel.app/work/51
title: "Holy RAG"
date: "2026"
image: /work/holy-rag.webp
link: https://holy-rag.vercel.app
site_tags: "AI, r&d"
tags:
  - website
  - project
---

> Project · 2026 · **AI, r&d**
> Live page: https://zenbauhaus.vercel.app/work/51 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/holy-rag.webp)

## Summary
<!-- sync:description:en -->
A Bible chatbot that answers only with cited verses from the whole King James Version, and flips to the 1613 Czech Kralice Bible in one click. It has no database: the text and its int8 embeddings ship inside the deployment, and without an API key it still works as plain semantic search.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the constraint
answer questions about the bible, cite every claim, and run without a database. that last one shaped everything.

## no database
all **31,102 verses** of the King James Version, plus their embeddings quantised to **int8** (**11.9 MB**), ship inside the deployment. retrieval runs in the function itself — four tools for exact references, chapters, full-text and semantic search — and the model can only answer with what those tools return. no key configured? it degrades to semantic search instead of breaking.

## czech without a second index
the Czech **Kralice Bible** (1613) isn't embedded separately. it's an overlay aligned to the KJV **verse by verse**, so search still runs on one set of vectors and the answer swaps language at the end: about **4 MB** more text and **zero** new vectors.

## why
RAG demos usually hide their plumbing behind a vector database. this one is small enough to read whole — a useful reminder that for a fixed corpus, the index can just be a file.
<!-- /sync -->

## Links
- [main link](https://holy-rag.vercel.app)
- [try it](https://holy-rag.vercel.app)
- [source](https://github.com/WalterGropius/holy_rag)
