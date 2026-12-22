---
type: blog
source: public/blogs.json
id: eleven-lanes-nine-red-suites
slug: eleven-lanes-nine-red-suites
url: https://zenbauhaus.vercel.app/blog/eleven-lanes-nine-red-suites
title: "eleven lanes, nine red suites"
date: "2026-12-21"
image: 
site_tags: "engineering, methodology"
tags:
  - website
  - blog
---

> Blog · 2026-12-21 · engineering, methodology
> Live page: https://zenbauhaus.vercel.app/blog/eleven-lanes-nine-red-suites · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Eleven agents, one hour, one pull request to main with 25 issues in its closing list. Every lane was fine on its own. Merged together they turned nine test suites red, and not one of those was a broken feature.
<!-- /sync -->

## Body
<!-- sync:body:en -->
On 21 December eleven Claude Code sessions worked through skia's backlog at the same time, each on its own branch. The first commit was made at 18:26. At 19:24 there was one pull request to main, with **25 issues** in its closing list. That's **58 minutes**.

It's a nice number to say out loud. What went wrong inside the hour is more useful.

## eleven lanes, one red branch

The lanes were merged into one integration branch, and its root test suite had **nine suites red** that are green on main.

None of the nine was a feature that had stopped working. They were guards: tests that hold a rule for the whole codebase. For example:

- a new page relied on the middleware and didn't check the session itself
- a new rate-limit key contained a user's id and wasn't on the list of things to erase with an account
- a new admin action went in by id alone and wasn't on the list of those allowed to
- a new end-to-end spec could be narrowed by a flag that nobody had declared

A lane sees its own change. The rule it breaks is a list kept somewhere else.

## the fix is a lane of its own

One more session did nothing but the guards. It ran every root suite twice, on the integration branch and on main, because a red test only counts against the wave if main is green.

One suite was red on main too, with the same number. It stayed red and is listed as exactly that. The other nine were fixed where the cause was: the page got its own session check, the key got its entry in the erasure list. Where an exception really was the right answer, it went on the list with the reason written next to it.

After that, one pass regenerated all the generated files from the merged branch.

## the numbers

- root: **925** suites, **23,396** tests, one suite red, the same one as on main
- library: **1,181** suites, **17,401** tests, none red
- end-to-end tests run: **zero**

The zero was a rule for this run, not an accident. The specs are written, and the pull request lists them as owed, for a machine that can run them. Nine more issues are linked but stay open, because part of the work is left for a person or a bigger machine. One of them says it plainly: not done, no cause found by reading.

## the lesson

As I write this the pull request is still open. The hour was the cheap part, and what follows it is reading.

Where two lanes touch the same line, git tells you. It doesn't tell you about a rule that none of the lanes can see from inside. So the rules have to be tests, and somebody has to run all of them after the merge and compare them with main. I wrote down what a lane needs before it starts in [agents that ship](/blog/agents-that-ship). This is what the branch needs once they've all come back.
<!-- /sync -->
