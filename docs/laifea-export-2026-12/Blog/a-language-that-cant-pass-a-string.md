---
type: blog
source: public/blogs.json
id: a-language-that-cant-pass-a-string
slug: a-language-that-cant-pass-a-string
url: https://zenbauhaus.vercel.app/blog/a-language-that-cant-pass-a-string
title: "a language that can't pass a string"
date: "2026-05-19"
image: 
site_tags: "engineering, ai"
tags:
  - website
  - blog
---

> Blog · 2026-05-19 · engineering, ai
> Live page: https://zenbauhaus.vercel.app/blog/a-language-that-cant-pass-a-string · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
I wrote a Claude-Code-style agent in Zero, a pre-1.0 language whose backend can't pass a string to a function. So it's one 758-line main — and the failures that cost me were the ones that said yes.
<!-- /sync -->

## Body
<!-- sync:body:en -->
In May I built zcc, a small Claude-Code-style coding agent. You give it a task and a list of files; it sends them to any model behind an Anthropic or OpenAI-compatible endpoint and writes back every `@@WRITE path … @@END` block in the reply. The agent itself is ordinary: one HTTP call, some JSON, a line protocol. I wrote it in Zero, Vercel Labs' pre-1.0 "agent-first" language, and the language was the hard part.

## no functions, one main

Any helper that takes a buffer fails like this:

```
./src/main.0:28:16 CGEN004: direct backend parameter type is unsupported
  expected: direct ELF64 object MVP subset
  actual: MutSpan<u8>
```

Zero's direct ELF64 backend only implements a calling convention for primitive integers. A function taking a `Span`, `MutSpan`, `String`, `Maybe` or shape is rejected; a control function with primitive parameters compiled to an **880-byte** object. Nothing with a pointer and a length can cross a call.

So `src/main.0` is **758 lines** and `main` is the only function in it. The same five-line copy loop appears 12 times in the request builder alone, and the JSON escaper is written out twice. There's no `else if` either, so branches nest as `else { if … }`. The deepest line in the file sits 13 levels in, and all it does is write a `?` in place of a `\uXXXX` escape — no bitwise operators, so no way to decode it.

## a byte of buffer, forty bytes of code

Zero-initializing a fixed array, `[0_u8; N]`, compiles to N separate stores: about **40 bytes of machine code per byte of buffer**. Measured:

- 4,096 B → **164 KB** object, 181 KB binary
- 65,536 B → **2.62 MB**
- 1,048,576 B → **41.9 MB**

zcc keeps six buffers — task 8 KB, prompt and files 48 KB, one file 32 KB, request and response 128 KB each, output 64 KB. That's **408 KB** of zeros, and it ships as a **~16 MB** binary. A 1 MB response buffer isn't a tuning knob; on its own it's a 42 MB executable.

## the failures that said yes

CGEN004 was the biggest wall, but an honest one: file, line, column, type. The expensive failures were the ones that said yes.

`std.proc.spawn("sh -c 'echo hi > /tmp/x'")` returned **0** and created no file. It takes no argv and captures no output; the exit code is all you get, and here it reported success for nothing.

HTTP was worse. The runtime only compiles its curl path under `__has_include(<curl/curl.h>)`. Without the dev headers it builds a stub that answers every fetch with "provider unavailable". The program compiles, links and starts — and the network is dead. That one cost real debugging time. The fix was to vendor the curl headers: now the real code always compiles, and a missing libcurl is a link error instead of a binary that can't talk.

The released compiler also predated the syntax its own examples use, so `build.sh` builds Zero from source.

## the walls, written as tests

Some limits became design. No stdin, so no REPL: one task per run. No usable process API, so no shell tool. No way to turn bytes into a `String` path, so the model can only rewrite files named on the command line — sandboxed by construction, not by policy.

The rest I wrote down. `docs/ZERO_UPSTREAM_PLAN.md` is **378 lines** and **11 items**, ranked P0 to P2: a parameter ABI for fat pointers, `Maybe` and shapes; zero-init via `.bss`; host linking for `zero run`; a real `std.proc.run` with pipes and a timeout; JSON accessors; bitwise operators; span paths; stdin; `else if`; release hygiene; a loud error when a `net` program has no libcurl. Each has the evidence, the root cause in a named C file of the compiler, a proposed change and an acceptance test as a conformance fixture: a `[1048576]u8` buffer that must link under 256 KB, `/bin/echo hi` that must come back as `hi\n`.

The final criterion is zcc itself — rewritten with the six helpers it never got to have, `appendByte`, `appendSpan`, `appendEsc`, `findSub`, `jsonUnescape`, `envOr`, with 1 MB buffers and a binary under 1 MB.

## the lesson

The loud failure cost me structure: one 758-line function. The quiet ones cost me time. A pre-1.0 toolchain will refuse plenty, and that's fine — a refusal comes with a line number. The worst answer a young tool can give is a yes that does nothing.

And a workaround is only half the work. The other half is the test that will prove it's no longer needed. "It doesn't work" is a mood; a size table and a fixture are a spec.
<!-- /sync -->
