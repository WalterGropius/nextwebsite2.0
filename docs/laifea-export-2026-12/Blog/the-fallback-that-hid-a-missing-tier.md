---
type: blog
source: public/blogs.json
id: the-fallback-that-hid-a-missing-tier
slug: the-fallback-that-hid-a-missing-tier
url: https://zenbauhaus.vercel.app/blog/the-fallback-that-hid-a-missing-tier
title: "the fallback that hid a missing tier"
date: "2026-07-15"
image: 
site_tags: "architecture, engineering"
tags:
  - website
  - blog
---

> Blog · 2026-07-15 · architecture, engineering
> Live page: https://zenbauhaus.vercel.app/blog/the-fallback-that-hid-a-missing-tier · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
My PDF parser hands a document to Gemini when its free OCR tier fails. On Vercel, OCR was never installed and nothing errored: scans came back fine, in ~1.6 s instead of ~3.9 s, on the one tier billed per call.
<!-- /sync -->

## Body
<!-- sync:body:en -->
ChatSPC answers questions from Czech drug documentation: the SPCs that SÚKL, the state drug agency, publishes and revises every week. Every night at 02:00 UTC a cron picks up the week's changes and sends each changed PDF to docparser, a small service I built to turn PDFs into Markdown and then HTML. It has three tiers: pdfplumber for born-digital text, RapidOCR on CPU for scans, Gemini Flash Lite for mixed pages with figures. If a tier fails or comes back empty, the next one takes the document.

That last sentence is the whole story.

## the wall that was a setting

In May, PDF parsing lived inside ChatSPC as a Python function on Vercel. On 26 May 2026 I deleted it: pdfplumber's native dependencies (pdfminer.six, Pillow, cryptography) pushed the function past the **250 MB** unzipped limit and blocked deploys. The commit calls it "an unshrinkable Python bundle". For about six weeks parsing was a workstation job and the cloud ingest stayed shelved, against a catalogue of 7,000+ PDFs.

That limit is the standard one, not the only one. Setting `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` on the project turns on Large Functions: Python functions up to **5 GB**. docparser now ships pdfplumber, an OCR stack and pandas in a single function. I had designed around a number without checking whether it moved.

The belief leaked into the new service, too: its first commit documented that OCR didn't fit on Vercel, so there "OCR-routed docs escalate to Gemini". Degrading to the paid tier was the written plan.

## nothing errored

The same afternoon, 6 July 2026, I turned Large Functions on and added the OCR stack (`pymupdf`, `rapidocr-onnxruntime`, `opencv-python-headless`) to `requirements.txt`. The commit says it was verified "on the exact Vercel dependency set".

It wasn't the set Vercel used. Vercel's uv-based Python builder installs `[project.dependencies]` from `pyproject.toml`, not `requirements.txt`, and in `pyproject.toml` the OCR stack sat under optional dependencies. The deployed function had no `fitz`.

So the OCR tier raised "PyMuPDF is not available", the pipeline wrote that into `attempts[]`, moved on to Gemini, and Gemini transcribed the scan just fine. The response said `ok: true`.

Measured warm on the live deployment, OCR takes **~3.9 s** a page and Gemini **~1.6 s**. The broken deploy made scans *faster*, and the output was good. Status, quality, latency: every signal I'd watch got better. Only one thing got worse: each scan was now a billed API call instead of free CPU work.

That's what a fallback chain does when it degrades silently. It turns an outage into a bill. I got lucky: the fix landed three minutes later, hours before ChatSPC's nightly cron was wired to the service. Nothing in the design would have told me.

## make every tier prove it's there

- **Dependencies where the builder reads them.** The OCR stack moved into `[project.dependencies]`. RapidOCR ships its models inside the wheel, so nothing downloads at runtime on a read-only filesystem.
- **A readiness page.** Since 15 July 2026, the key-gated `GET /info` probes each tier with `importlib.util.find_spec` (no imports, no side effects) and reports which tiers and formats this deployment can actually serve. A missing tier shows up there as `false`, not as a quiet fallback.
- **The path on every record.** Every result carries `attempts[]` (tier, ok, chars, ms), and ChatSPC writes the winning tier into each post's metadata as `parse_mode`.

And a gate on the winning tier, not just the output. The bench checks each document for length, required text, mojibake, and which tier won. For SÚKL leaflets exactly one tier is allowed:

```python
"allowed_modes": ["baseline"],
```

A leaflet that Gemini parses perfectly still fails. If the Gemini share creeps up, that's a routing regression to fix, not a reason to widen the gate.

## the numbers

- A live SÚKL week (`SOD20260707i`): **70/70** SPC PDFs pass the gate on the free baseline tier.
- Warm (cold) per tier on the live deployment: baseline **~20 ms** (~300 ms), Gemini **~1.6 s** (~3.8 s), OCR **~3.9 s** (~7.9 s). A batch of 10 digital PDFs: **~1.1 s**.

## the lesson

A fallback that always succeeds will also succeed over a broken deploy. It hides exactly the failures you'd want to hear about, and when the fallback is the expensive tier, you hear about them on the invoice.

So record which path ran, make every tier prove it's present, and gate on the cheap one winning. A fallback can't fail, so something else has to.
<!-- /sync -->
