---
type: blog
source: public/blogs.json
id: a-202-is-not-the-page
slug: a-202-is-not-the-page
url: https://zenbauhaus.vercel.app/blog/a-202-is-not-the-page
title: "a 202 is not the page"
date: "2026-09-01"
image: 
site_tags: "engineering, data"
tags:
  - website
  - blog
---

> Blog · 2026-09-01 · engineering, data
> Live page: https://zenbauhaus.vercel.app/blog/a-202-is-not-the-page · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
72 of 80 alerts from my AML regulation monitor were EUR-Lex's bot wall answering HTTP 202 with an empty page. The noise buried a real change — exactly the kind it was built to catch.
<!-- /sync -->

## Body
<!-- sync:body:en -->
AML Proof helps Czech obliged entities keep up with anti-money-laundering law, and that law is moving fast: AMLR, AMLD6, AMLAR, a new EU authority. So in July I set up a small watcher for it, `amlproof-regwatch` — a Python script on a GitHub Actions cron that fetched **8** regulatory pages every morning, diffed each one against yesterday, and opened an issue when anything changed.

Between 9 July and 31 August it flagged **80** changes in **24** alerts. **72** of them were the same thing.

## what broke

Four of the eight pages lived on EUR-Lex, and each one alternated between two states: the full document — **2,691** lines for AMLAR, **3,378** for AMLD6, **3,881** for the consolidated AMLR — and a snapshot one line long with nothing in it. Full, empty, full, empty. All four flipped together on the same **18** days, and every flip counted as a change.

The README had planned for false alarms. It said EUR-Lex might now and then change its markup without changing the content: one false alarm, the snapshot gets overwritten, then quiet. It was 72.

## a 202 is a success

EUR-Lex sits behind AWS CloudFront and WAF. A server-side fetch with no browser behind it gets a bot challenge: **HTTP 202**, an empty body, and `x-amzn-waf-action: challenge`.

regwatch did guard against bad fetches. The docstring even says why — so that one server outage doesn't act as a false alarm:

```python
try:
    current = fetch(url)
except Exception as e:
    errors.append(f"{wid}: {url} -> {e}")
    continue
```

The guard worked. On 7 August all four EUR-Lex fetches hit the 60-second timeout, went to the error log and raised nothing. But a 202 doesn't raise; urllib only throws outside the 2xx range. So the empty body went through `normalize()`, came out as a single newline, and was saved as the page. The next run got either the real document or another challenge, and the diff was the whole document, added or deleted.

The very first snapshots, on 8 July, were already empty for all four. The baseline was the challenge.

## what it hid

The fourth EUR-Lex page lists the national measures transposing AMLD6, member state by member state. My watchlist note for it says every addition is new national law. Over the summer its full snapshots grew **2,372 → 2,492 → 2,705 → 3,049** lines; counted inside, the listed measures went from **67** to **116**.

No alert ever showed that. Every diff on that page was full against empty, so the growth only appears if you pull the full versions out of separate alerts and compare them yourself. The biggest step, 84 to 116, came in August — a month in which regwatch sent **12** alerts with **48** changes, and not one of them was real.

## the fix

The app runs its own monthly check against the same site: it reads the EU high-risk third-country annex from EUR-Lex and compares it with the list from FAÚ, the Czech FIU. It had the same blind spot. The empty body read as "the page structure changed", and every run raised a false alarm. On **1 September** I fixed that one:

- a 202, an empty body or the WAF header is reported as "source temporarily unavailable", never as a change;
- EUR-Lex loads in headless Chromium, which solves the challenge; both requests share one browser context, and so one WAF token;
- the HTML fetcher is injectable, so the parsers stay testable without a browser;
- the EUR-Lex annex became a non-critical source. FAÚ's file already carries the EU and FATF columns, so a failed EUR-Lex fetch alone raises nothing.

End to end, EUR-Lex returned **26** countries (consolidated version of 29 January 2026) and matched FAÚ. **29/29** tests.

regwatch never got the same fix. `watch.py` didn't change after its first commit, and the repo's last commit is from 31 August.

## the lesson

Of the 80 flagged changes, **8** were pages that had actually changed — seven on the AMLA tracker, one on FAÚ, a few of them menu edits. That's **10%** precision, and at 10% you stop reading. A monitor whose false alarms train you to ignore it is worse than none: without one, at least you know you aren't watching.

A status code tells you the server answered, not what it answered. Before you diff, check that you got the page you meant to fetch — and never let nothing overwrite yesterday's page.
<!-- /sync -->
