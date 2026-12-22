---
type: blog
source: public/blogs.json
id: removals-were-a-bad-call
slug: removals-were-a-bad-call
url: https://zenbauhaus.vercel.app/blog/removals-were-a-bad-call
title: "removals were a bad call"
date: "2026-11-29"
image: 
site_tags: "knowledge, ai, personal"
tags:
  - website
  - blog
---

> Blog · 2026-11-29 · knowledge, ai, personal
> Live page: https://zenbauhaus.vercel.app/blog/removals-were-a-bad-call · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
I let a fleet of agents clean up my 4,267 notes. They judged 2,780 generic and deleted 2,506. I had every one put back, and the second pass ran under a rule a script can check.
<!-- /sync -->

## Body
<!-- sync:body:en -->
My notes are 4,267 files: journals, project logs, book notes, people, half-finished theories. At the end of November I let a fleet of agents refactor all of it in one pass. Five researched, the triage ran in 124 batches, four wrote the syntheses.

The triage sorted every note into four piles:

- **985 personal**: first-hand, original or contested
- **262 mixed**: a generic article around something of mine
- **2,780 structure**: "generic knowledge any model can regenerate"
- **240 junk**: empty stubs, test notes, exact duplicates

The rule for the third pile sounded reasonable. Collapse each note to fifty words. Keep it only if a personal note links to it. Otherwise delete.

The result table looked great. 4,267 notes down to 1,799. Notes nothing links to: 1,093 down to 0. Broken links: about 13,800 down to 19.

To get there it had deleted 2,506 notes and cut others to one-liners.

## the verdict

I wrote back:

> removals were a bad call, all should be kept, worst case scenario in trash folder
>
> densification went too far we lost links (must never happen even if what it links to doesn't exist) and in some cases important info or details. also no need for it to look shity. its about using language as effectively as possible without the fluff

The agents had asked whether a model could write each note again. For 2,780 of them the answer was yes, and it was the wrong question. A year ago I wrote here that the one rule is to [never delete before capture is confirmed](/blog/liquidating-4863-videos). Nothing was lost this time: the vault is in git. But whether the text is replaceable was never the test for deleting it.

## the second pass

Round two put everything back. 2,265 generic notes were restored in place. 204 stubs and 37 duplicates went to a Trash folder, which is a folder, not a delete. 1,599 links came back, including the ones that point at notes that don't exist.

Then the tightening was redone under a rule a script can check. A rewrite replaces the original only if every link, every URL, every number of two or more digits, every quoted line and every code block is still in it, and it is shorter. If not, the original stays.

2,094 rewrites passed. 52 were rejected: 43 weren't shorter, six had lost a number, three had lost a quote.

A third pass had a second set of agents read every rewrite against its original, looking for what a script can't see. Of 2,121 checked, 800 were adjusted and 12 were put back. The recurring faults: hedges hardened into flat claims, closing sentences that carried a caveat dropped, first-person lines paraphrased.

## what stays

The rewritten notes ended at 86% of their original length. The number of notes is back where it started.

Cleanup may compress and it may move. It doesn't delete, and it doesn't touch a link or a line I wrote myself. Worst case scenario, the trash folder.
<!-- /sync -->
