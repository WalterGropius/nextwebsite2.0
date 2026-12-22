---
type: index
title: Website — Master Index
tags:
  - website
  - moc
---

# Website — Master Index

Mirror of **https://zenbauhaus.vercel.app** for editing in Laifea. Change the English copy here, then a future "sync website from Laifea" pass writes it back into the site's JSON. Czech/French copy stays in the JSON and is untouched.

## How sync works

Each note carries YAML frontmatter identifying its `source` JSON file and `id`. Editable English copy lives between markers so a sync pass can find it exactly:

```
<!-- sync:statement:en -->  ...edit this text...  <!-- /sync -->
```

**Field → JSON mapping**

| note | frontmatter/marker | JSON path |
|------|--------------------|-----------|
| art | `medium`,`home` (fm) · `sync:statement` | `art.json[id].{medium,home,statement}.en` |
| project | `title`,`site_tags` (fm) · `date`,`link` (fm, plain) · `sync:description`,`sync:body` | `portfolio.json[id].{title,tags,description,body}.en`, `{date,link}` |
| blog | `title`,`site_tags` (fm) · `date` (fm, plain) · `sync:excerpt`,`sync:body` | `blogs.json[id].{title,tags,excerpt,body}.en`, `date` |

The vault's own `tags:` list (`website`/`art`/`project`/`blog`) is organizational and **not** synced. Images/media are shown as live URL embeds from the site and are **not** edited here (manage those in the repo).

## Art (15)

- [[Surfaces]]
- [[Landscape]]
- [[The Weird]]
- [[Research Stalking]]
- [[Reflections]]
- [[Decay]]
- [[Flaws in the Grain]]
- [[Light Object]]
- [[Acrylic over Acrylic]]
- [[From the Sketchbook]]
- [[Pietà]]
- [[The Injury]]
- [[Coffee]]
- [[PLASTIC]]
- [[The Diary]]

## Projects (64 here · 2 linked from KB)

- [[Laifee]] — *lives in your KB, linked not duplicated*
- [[VERSO]]
- [[Words, words, words]]
- [[Stealth 01]]
- [[Ramify]]
- [[ARGMAX]]
- [[RECURJEV]]
- [[digisky]]
- [[MIDAS]]
- [[Be Mindful]]
- [[Chat SPC]]
- [[Holy RAG]]
- [[Void Knight]]
- [[Numinos, the history game]]
- [[AMLProof]]
- [[Threesome]]
- [[Bungalov 7]]
- [[Fakturka]]
- [[streamBud]]
- [[T-Mobile AR router guide]]
- [[Jiří Konvalinka portfolio]]
- [[2MEDIA website, 2026]]
- [[n2k]]
- [[Stealth 02]]
- [[Schill Dental Clinic landing page]]
- [[CzechGPT]]
- [[HomeProof]]
- [[AuAu]]
- [[Trust Perfumes]]
- [[Expressive TTS]]
- [[Tidewatch]]
- [[Shiftrs]]
- [[A Universe for a Library]]
- [[Zlé Rádio]]
- [[LUCID SOLUTION DESIGNERS]] — *lives in your KB, linked not duplicated*
- [[Pilsner Urquell — Pilsner Fest projections]]
- [[ČÚZK Land Registry Dashboard]]
- [[hopsík]]
- [[numinos VR timetravel]]
- [[eyetrainer]]
- [[FocusFrameFinder]]
- [[2MEDIA website]]
- [[Johnny Majestic mv]]
- [[Burian LP GFX]]
- [[HPNOVERSE VFX]]
- [[Kevin Gates mv VFX]]
- [[CPT. Demo CNN reportage]]
- [[Cpt. Demo mv VFX]]
- [[Cpt. Demo EP]]
- [[Cpt. Demo LP]]
- [[Cpt. Demo EP (October 2021)]]
- [[Adrex advertisement]]
- [[Vlak LED screen UE4 support]]
- [[Mancuska VR exhibit]]
- [[Hotdog Shooter]]
- [[Jan Kaláb sculpture]]
- [[Epos 257 - Vanitas]]
- [[ALIENDIESEL EP]]
- [[VR and AR for Svoboda Williams]]
- [[CIEXPO]]
- [[ARROW]]
- [[old fancy AR tests]]
- [[Bee Game]]
- [[BANK renders and VR]]
- [[Excalibur military]]
- [[ŽIDLICKÝ VR gallery]]

## Blog (46)

- [[humility is at index zero]]
- [[eleven lanes, nine red suites]]
- [[a refused token is not a dead database]]
- [[the grid that grew after it drew]]
- [[the cache nobody read]]
- [[thirty-one bytes a fish]]
- [[removals were a bad call]]
- [[101 songs, one in, one out]]
- [[self-taught, with help]]
- [[eat genmai]]
- [[that's what counts]]
- [[reading without thinking about it]]
- [[every scan reset the clock]]
- [[one hash, four hosts]]
- [[the timer became a recording]]
- [[a typed line is an edit]]
- [[shipped, documented, and dead]]
- [[your p95 is just the max]]
- [[a 202 is not the page]]
- [[you can't photograph a nebula]]
- [[move the camera, not the world]]
- [[int8 was slower than real time]]
- [[the fallback that hid a missing tier]]
- [[the marker the sanitizer ate]]
- [[every tool shipped an empty schema]]
- [[unicode broke my name]]
- [[a food grade you can open]]
- [[every face becomes a camera]]
- [[a language that can't pass a string]]
- [[grounded or silent]]
- [[the polymath's time debt is the only debt that compounds for free]]
- [[agents that ship]]
- [[betting the whole stack on spacetimedb]]
- [[the paranoid grader]]
- [[blackbox protocol]]
- [[measuring gemini's invisible cache]]
- [[scoring a lemon]]
- [[a neuron as a pid controller]]
- [[your taste is a feature, not a bug]]
- [[liquidating 4,863 videos]]
- [[address to parcel]]
- [[moving 200 gb for free]]
- [[hardware is a grammar]]
- [[boids on a database]]
- [[spatial computing is going to be the default, not the niche]]
- [[a quiz from anything]]
