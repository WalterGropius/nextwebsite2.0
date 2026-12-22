---
type: blog
source: public/blogs.json
id: a-refused-token-is-not-a-dead-database
slug: a-refused-token-is-not-a-dead-database
url: https://zenbauhaus.vercel.app/blog/a-refused-token-is-not-a-dead-database
title: "a refused token is not a dead database"
date: "2026-12-21"
image: 
site_tags: "engineering, architecture"
tags:
  - website
  - blog
---

> Blog · 2026-12-21 · engineering, architecture
> Live page: https://zenbauhaus.vercel.app/blog/a-refused-token-is-not-a-dead-database · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Every server call to skia's database failed while the database was running fine: it had stopped accepting our token. The health check couldn't tell the two apart, and neither could the browser, which offered the same token 115 times in ten minutes.
<!-- /sync -->

## Body
<!-- sync:body:en -->
On 19 December every call skia's server made to its database failed, each with the same message: `Invalid token: InvalidSignature`.

The database was fine. It was running and the data was all there. It had just stopped believing that the server was who it said it was.

The health check couldn't see the difference. It reported a database that was down, and the runbook for that says to wait for the vendor. We could have waited for a long time.

## the server's half

The repair itself is short: a new token, a check that it really is the owner's, a full backup, a redeploy. The most likely cause is a signing key that changed on the database's side. That isn't confirmed, so the write-up says so.

I can't say exactly how long it lasted either. The best trace is that the jobs that run every six hours had nothing on record for more than **18 hours**. They couldn't report that they were failing, because the log of their runs lives in the same database.

## the browser's half

The same thing can happen to a person: their browser holds a token signed with the old key. The connection code did have an error handler, but it never looked at the error. A test with the real SDK and a faked refusal showed what that means. The same token was offered **115 times in ten minutes**, and no connection ever opened. Reloading didn't help, because the token is kept in local storage.

Behind that bug was a second one. When a connection dropped with a write on its way, the SDK rejected the call, and the write queue read that as the server saying no. Text went to the Inbox marked as refused. A delete or a moved card was simply gone. That one doesn't need a bad key. Any disconnect will do.

## the fix

- the server raises a separate alert for a refused token, at most once every five minutes, and the health check now says `token_rejected` or `unreachable`
- a browser offers a refused token once. The next connection goes without one, gets a new identity and links it to the account, at most one new identity a minute
- only a **401** counts. A 503 or a dead network keeps the token
- the old token stays in place until the new one replaces it
- the queue keeps a write whose connection was lost and sends it on the next one

## the numbers

Five test cases run against the real SDK with only the network faked. Four of them fail on the old code. The fifth, a 503 that has to keep the token, passes on both, as it should. The **5,436 tests** in the 320 files that depend on the change pass.

As I write this, both halves are merged into the branch for this wave of work, and not yet into main.

## the lesson

"Can't connect" is two different sentences. *Nobody's there* means wait. *I don't know you* means that waiting is the one thing that won't help. An error handler that doesn't read the error turns the second into the first.
<!-- /sync -->
