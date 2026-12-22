---
type: blog
source: public/blogs.json
id: reading-without-thinking-about-it
slug: reading-without-thinking-about-it
url: https://zenbauhaus.vercel.app/blog/reading-without-thinking-about-it
title: "reading without thinking about it"
date: "2026-11-03"
image: 
site_tags: "learning, ai, craft"
tags:
  - website
  - blog
---

> Blog · 2026-11-03 · learning, ai, craft
> Live page: https://zenbauhaus.vercel.app/blog/reading-without-thinking-about-it · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
My theory: for a lot of kids reading never went automatic, so a page burns the attention the story needs. It turns out that's a 1974 theory with a name. I built three drills around what the research actually supports.
<!-- /sync -->

## Body
<!-- sync:body:en -->
When I learned to read, it was exciting. I read everything I saw. I think most people had that, up to about my generation. I don't see it in a lot of kids now. They don't even read signs. My guess: a childhood of video and icons means less practice, and with less practice reading never quite goes automatic. If decoding still takes effort, it eats the attention that should go to meaning, and you end up reading the same page three times. I want my daughter to be able to read my favourite book without getting stuck on a page like that.

Before building anything, I checked whether the theory holds.

## the theory already has a name

It does, and it's older than I am. LaBerge and Samuels described it in 1974: attention is limited, and a reader who still has to *work* to recognise words spends it on recognition, with little left for comprehension. Once recognition is automatic, it stops costing attention. Perfetti's verbal-efficiency theory (1985) says the same thing in other words, and most serious reading-fluency work since is built on it.

The generational part is less settled. What has been measured is volume. In the US long-term NAEP survey, the share of 13-year-olds who read for fun almost every day fell from **27%** in 2012 to **14%** in 2023. Less reading means less practice, and practice is what makes recognition automatic. Stanovich called the compounding the Matthew effect: kids who read well read more, so they get better, so they read more. Nobody has shown that phones caused the drop. But the mechanism, less reading leading to less automatic reading, is well supported.

## globing

My grandfather taught me that you can read really fast. He called it *globing*. I never found the word in a book, but two real things sit close to it.

One is the Czech *globální metoda*, taught in Václav Příhoda's reform schools from 1928: children learned whole words as pictures before they learned letters. As a way to *learn* to read, it lost to phonics. As a description of where a skilled reader *ends up*, it isn't wrong. A fluent reader takes in a familiar word as one unit, at a glance. The catch is that this whole-word recognition is built *through* decoding, not instead of it. Ehri calls the process orthographic mapping.

The other is the tachistoscope. In 1942 the US Navy opened a recognition school at Ohio State under the psychologist Samuel Renshaw, who flashed aircraft and ship silhouettes for a fraction of a second until trainees knew them at a glance. Before the war he had flashed numbers to study reading, and by the 1960s the same kind of machine was flashing words in school classrooms. Recognition got faster. Whether reading got better was always less clear.

Speed reading is where globing stops. Rayner and colleagues reviewed the field in 2016: speed trades against comprehension, and the bottleneck is language, not the eyes. Skimming works when you only need the gist. Doubling your speed without losing understanding doesn't.

## three drills

So the goal isn't a speed-reading trick. It's making recognition automatic, then checking that understanding keeps up. [glance](/games/glance) has three exercises, and all three can run on a page of the book you're actually reading.

**Flash.** A word appears for one second. You type what you saw. Every hit halves the time. That was my original idea, plus two changes the research forced on it:

- **A mask.** Without one, a flashed word lingers in iconic memory for a few hundred milliseconds after it's gone, so a "16 ms" flash is really a quarter-second one. Each flash is followed by `#%&@` in the same shape, which wipes it.
- **A search, not endless halving.** Halving from one second reaches a single 60 Hz screen frame in six steps: 1000 → 500 → 250 → 125 → 63 → 31 → 17. So after the first miss the game binary-searches, in whole frames, between your fastest read and your slowest miss, then keeps drilling right at that edge until the third miss.

Durations are timed with `requestAnimationFrame`, and the game reports what was actually on screen. A 60 Hz display can't show 62 ms, so you'll see 67: four frames. Line mode does the same with whole phrases, and taking in a line at a glance is the closest thing here to globing.

**Vanishing page.** This one has the best evidence. Breznitz and colleagues (Nature Communications, 2013) erased text letter by letter at a pace a little faster than each reader's own, asked comprehension questions, and sped up after correct answers. Reading speed *and* comprehension improved, in typical and dyslexic adults, and the gains were still there six months later. The same training without the time pressure did nothing. Here the page erases itself word by word from the top, and longer words get proportionally more time. After three questions the pace goes up 8% or down 10%.

**Timed read.** Read a passage at your normal pace, press done, then tell it back, typed or dictated. Claude compares the retell with the original, scores recall, lists what you got, what you missed and what you mixed up, and gives one tip. With the quiz that makes *effective speed*: speed × understood, the number worth improving. For reference, adults reading silently average about **238 wpm** for non-fiction and **260** for fiction (Brysbaert's 2019 meta-analysis of 190 studies, in English). The popular figure of 300 is too high. There's also a *read it again* button. Rereading the same passage is the oldest fluency method there is (Samuels, 1979), and the history line shows the second read beating the first.

## what I left out

RSVP, the apps that flash a text one word at a time in one spot. Schotter, Tran and Rayner (2014) stopped readers from looking back and comprehension dropped. About one eye movement in ten goes backwards, and those regressions are part of understanding. Eye-span drills and Schulte tables are mostly folklore as far as reading goes. The real perceptual-learning result (Chung, Legge and Cheung, 2004: about **41%** faster reading after four days of letter training) was in peripheral vision, which isn't how you read a book.

## under the hood

- the flash writes to the DOM straight from `requestAnimationFrame`, bypassing React, so a re-render can't stretch a 17 ms frame into 34
- line answers are scored with a word-level longest common subsequence: 80% in order counts as read, so one slip in a five-word line passes and any slip in a short one doesn't
- answers ignore case, punctuation and diacritics (*být* = *byt*), because this trains reading, not typing
- the retell goes to `/api/glance/grade`, which asks Claude for JSON-schema output, caps the input at 9,000 characters, checks the origin and rate-limits by IP, because it spends a real key
- your text, bests and history stay in your browser's localStorage

The page she keeps rereading should become a page she reads without thinking about it. Then the story gets her attention instead of the letters.

## sources

- LaBerge & Samuels (1974), *Toward a theory of automatic information processing in reading*, Cognitive Psychology 6
- Perfetti (1985), *Reading Ability*
- Stanovich (1986), *Matthew effects in reading*, Reading Research Quarterly 21
- Ehri (2014), *Orthographic mapping in the acquisition of sight word reading, spelling memory, and vocabulary learning*, Scientific Studies of Reading 18
- Samuels (1979), *The method of repeated readings*, The Reading Teacher 32
- Breznitz et al. (2013), *Enhanced reading by training with imposed time constraint in typical and dyslexic adults*, Nature Communications 4:1486
- Rayner, Schotter, Masson, Potter & Treiman (2016), *So much to read, so little time*, Psychological Science in the Public Interest 17
- Schotter, Tran & Rayner (2014), *Don't believe what you read (only once)*, Psychological Science 25
- Brysbaert (2019), *How many words do we read per minute?*, Journal of Memory and Language 109
- Chung, Legge & Cheung (2004), *Letter-recognition and reading speed in peripheral vision benefit from perceptual learning*, Vision Research 44
- NAEP Long-Term Trend (2023), reading for fun among 13-year-olds
<!-- /sync -->
