---
type: blog
source: public/blogs.json
id: every-scan-reset-the-clock
slug: every-scan-reset-the-clock
url: https://zenbauhaus.vercel.app/blog/every-scan-reset-the-clock
title: "every scan reset the clock"
date: "2026-10-19"
image: 
site_tags: "engineering, craft"
tags:
  - website
  - blog
---

> Blog · 2026-10-19 · engineering, craft
> Live page: https://zenbauhaus.vercel.app/blog/every-scan-reset-the-clock · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Threesome's inventory autosave ran every 5 seconds — unless you scanned faster than that. Every scan reset the timer, so the people working hardest were the ones who never got saved.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Threesome is the POS and inventory system I built for two second-hand shops in Prague. An inventory there is a blind scan: someone walks the racks with a phone and scans everything physically there, and anything expected but unscanned becomes a discrepancy for a manager. The second bug sheet from the shops listed two problems that looked unrelated: the camera kept dropping out during long inventories, and for fast scanners, nothing new reached the server until they paused.

## the camera that restarted on every scan

`BarcodeScanner` opened the camera inside a `useEffect` with the dependency list `[facingMode, onScan]`. The inventory page passed it `handleScan`, dutifully wrapped in `useCallback` — with `scannedBarcodes` in its own dependency list. A scan changes the set, the new set makes a new callback, the new callback re-runs the effect. So every new item scanned stopped the `MediaStream` and asked `getUserMedia` for a fresh one. The sell page did the same through its cart.

Three things made it worse. Any camera error went straight to a red Reload Page panel, and a camera released a moment ago is often still busy. `playBeep()` created a new `AudioContext` per scan and never closed one, and iOS Safari only allows so many. And detection ran on a fixed `setInterval` — **300 ms** native, **400 ms** WASM — around an async call, so slow frames could stack detections.

## the save that waited for a pause

The inventory page saved to the server on a timer. The comment above it promised: *"even if user keeps scanning without stopping, we save every X seconds."* The code under it:

```tsx
useEffect(() => {
  const interval = setInterval(async () => {
    /* save scannedBarcodes if the count changed */
  }, 5000)
  return () => clearInterval(interval)
}, [sessionId, scannedBarcodes, saveToSession])
```

`scannedBarcodes` is in the list, so each scan cleared the interval and started a new **5-second** one. It fired only after five seconds *without* a scan. I wrote a heartbeat and shipped a debounce. The phone kept a localStorage backup, so nothing was lost yet — but the server copy is what survives a flat battery or a different phone, and it fell furthest behind for whoever worked fastest.

## the fix

The same move, twice: values that change go through refs, and long-running effects depend only on their own lifecycle.

```tsx
const scannedRef = useRef(scannedBarcodes)
useEffect(() => { scannedRef.current = scannedBarcodes }, [scannedBarcodes])

useEffect(() => {
  if (!sessionId) return
  const interval = setInterval(flushSave, 5000)
  return () => clearInterval(interval)
}, [sessionId, flushSave])
```

`flushSave` reads `scannedRef.current`, skips if a save is already in flight, and also runs on `visibilitychange` → hidden, when the phone locks or the app is switched. The scanner keeps the latest `onScan` in a ref too; its effect now depends on `[facingMode, restartKey]`, so the camera restarts only when something asks it to.

Plus:

- one shared `AudioContext` for every beep, resumed if suspended
- a detection loop that schedules the next tick only after the current one finishes: **250 ms** with the native `BarcodeDetector`, **350 ms** with the zxing-wasm fallback, now loaded once
- a watchdog: if `video.currentTime` stops advancing for **6 s** — iOS can freeze a stream without ending the track — restart the camera; after **3** automatic restarts in a row, stop and show a Restart Camera button
- the camera is released while the page is hidden and restarted on return
- Submit Inventory now confirms first, with found / missing / extra counts — submitting closes the session for good

## the numbers

- camera restarts per new item scanned: **1 → 0**
- server save: after **5 s** of silence → every **5 s** regardless, and when the phone locks
- detection: **300 / 400 ms**, free to overlap → **250 / 350 ms**, never overlapping
- the scanner component: **+218 / −66** lines, inside a bug-sheet PR of **28 files, +2,533 / −364**

## the lesson

A dependency array is a restart schedule. Every value in it is an event that tears the effect down and starts it again — fine for a lookup, wrong for a camera, a timer or a socket that's meant to run continuously. Both bugs grew with scanning speed and session length, which is why they came in on a bug sheet, not in testing.

A timer that resets on activity starves exactly the busiest user. If something has to keep running while people work, don't let it depend on the work.
<!-- /sync -->
