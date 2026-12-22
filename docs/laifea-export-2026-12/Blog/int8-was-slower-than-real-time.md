---
type: blog
source: public/blogs.json
id: int8-was-slower-than-real-time
slug: int8-was-slower-than-real-time
url: https://zenbauhaus.vercel.app/blog/int8-was-slower-than-real-time
title: "int8 was slower than real time"
date: "2026-07-31"
image: 
site_tags: "performance, ai"
tags:
  - website
  - blog
---

> Blog · 2026-07-31 · performance, ai
> Live page: https://zenbauhaus.vercel.app/blog/int8-was-slower-than-real-time · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
The int8 build of my CPU text-to-speech model was supposed to be the fast one. In my benchmark it took 1.13 seconds to make one second of speech — slower than playback, and slower than the fp32 file it was meant to replace.
<!-- /sync -->

## Body
<!-- sync:body:en -->
I wanted my own text-to-speech to replace a hosted realtime voice API: expressive (emotion, laughs, breaths), on CPU, fast enough for live conversation, deployable as a Vercel Python function. The expressive open models — Bark, Fish Speech, Chatterbox, Parler — are autoregressive and many times slower than real time on CPU. Kokoro-82M is the opposite: non-autoregressive, 82M parameters, fast — and trained on clean, evenly read speech, so it sounds flat and can't laugh or breathe. The plan: the model supplies the voice, a layer on top supplies the performance.

## the optimisation that lost

Speed was the whole point, and everyone knows what you do to a model on CPU: quantise it. The ONNX release I used ships four weight files, so I ran all of them on my 4-core machine, same input. RTF is seconds of compute per second of audio; above 1.0, playback outruns generation and the stream stalls.

| weights | size | load | RTF |
|---|---|---|---|
| fp32 | 326 MB | 1.1 s | **0.21** |
| fp16 | 163 MB | 6.2 s | 0.21 |
| int8 | 92 MB | 0.9 s | **1.13** |
| q8f16 | 86 MB | — | segfaults |

The int8 export was **slower than real time** — more than **5×** slower than the fp32 file it was supposed to beat. fp16 matched fp32 on speed and paid a one-off casting cost at load. q8f16 crashed onnxruntime outright.

On this architecture, dequantisation overhead dominates. And the one thing quantisation reliably fixes — file size — wasn't my constraint. Vercel's large functions allow up to **5 GB**. So I ship fp32, fetch the weights at build time so they live inside the bundle, and set `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` because the bundle is over 250 MB. If the build step can't fetch them, loading falls back env → bundled → /tmp → Hugging Face instead of failing.

## where the emotion lives

The second instinct was just as automatic: the model is flat, so process the audio. Before bolting DSP on, I looked at what the model already takes as input. Kokoro is a StyleTTS2 derivative, and each voice is a `(510, 1, 256)` tensor — one 256-number style vector per phoneme-token count. I swapped each half of that vector between two voices and measured the output duration:

- baseline: **2.950 s**
- dims 0:128 replaced: **2.950 s**, unchanged
- dims 128:256 replaced: **3.375 s**

The first half feeds the decoder — timbre, *who* is speaking. The second feeds the duration, F0 and energy predictor — *how* they speak. So emotion only touches the second half, scaled around that voice's own mean:

```python
pros = out[:, 128:]
out[:, 128:] = (voice_mean_prosody + (pros - voice_mean_prosody) * gain) * bias
```

At gain 1.6 the same line goes from 2.95 s to 2.67 s and F0 spread rises from 29.7 to 34.8, while median pitch stays at 197 Hz. That's an arousal axis with the speaker held still — and a test asserts the timbre half comes out bit-for-bit identical.

## laughs from the model, breaths from noise

The same rule — keep the voice — decided the cues. A laugh is the model reading `hˈɐ hˈɐ hˈɐ`, which gives the three-pulse envelope of a real laugh in the caller's own voice; a sampled laugh would belong to somebody else. Breaths went the other way: ask Kokoro for `hːːː` and you get a fully voiced vowel, because every phoneme it knows is speech. Real breath is turbulent noise, so it's band-passed noise generated in DSP.

Pitch goes through the model too. Shifting pitch at constant duration normally costs a WSOLA time-stretch, ~100 ms per chunk. Instead I generate at `speed / r` and resample by `r`: one polyphase filter, and the model predicts real durations.

## the numbers

In my benchmark, on 4 cores: **~440 ms** to first audio and RTF **0.22**; cold start ~1.0 s to load plus ~0.4 s for the first inference. Time to first audio tracks the length of the first chunk, so the opener is capped at five words: **405 ms** at five versus **640 ms** at eight. Around it: 18 emotion presets, 26 non-verbal cues, 54 voices, 8 languages, 134 tests.

## the lesson

Quantisation is a size optimisation that is sometimes also a speed one. Here it wasn't, and the space it saved wasn't scarce. Measure the variant before you believe the folklore.

And when a model is fast but flat, don't start with the audio. Look for the part of its conditioning that carries *how* rather than *who* — here it was half of a 256-number vector.
<!-- /sync -->
