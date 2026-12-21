---
type: project
source: public/portfolio.json
id: 11
slug: jan-kal-b-sculpture
url: https://zenbauhaus.vercel.app/work/11
title: "Jan Kaláb sculpture"
date: "July 2020"
image: /image27.jpg
link: https://sketchfab.com/models/e136d0a11db84dddb65485134a39ffbb
site_tags: "3D, r&d"
tags:
  - website
  - project
---

> Project · July 2020 · **3D, r&d**
> Live page: https://zenbauhaus.vercel.app/work/11 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/image27.jpg)

## Summary
<!-- sync:description:en -->
I made a 3d model in blender based on mockups and technical drawings to preview a sculpture and prepare it for cnc milling
<!-- /sync -->

## Details
<!-- sync:body:en -->
Jan Kaláb is a Czech painter who'd started moving his canvases into the third dimension. He had the sculpture as a paper maquette and a stack of pencil-on-tracing-paper dimensions; he needed a digital twin he could send to a CNC shop and a render he could send to galleries before the milling bill came due.

## the request

Take the maquette + drawings, build a **clean parametric model**, and produce:

1. A render the gallery can put in their newsletter.
2. A file the CNC shop can mill from a block of foam without surprises.

## modeling

Built in Blender. The shape was a stack of swept revolution surfaces with a couple of boolean cuts; nothing fancy, but the tolerance had to be tight enough that the CNC operator didn't have to second-guess any edge.

- Modeled to scale (working units = mm)
- Topology cleaned for subdivision (no triangles on the visible faces)
- Manifold check before export
- Exported as **STEP** for the mill, **GLB** for the web

## what made it hard

The hardest part wasn't the geometry — it was the *measurement reconciliation*. The pencil drawings disagreed with each other by a few millimetres in places. I went back to Jan with a list of conflicts and we picked the canonical number for each one before any model lifted off the ground. That conversation saved a week of CNC re-cuts.
<!-- /sync -->

## Links
- [main link](https://sketchfab.com/models/e136d0a11db84dddb65485134a39ffbb)
- [sketchfab](https://sketchfab.com/models/e136d0a11db84dddb65485134a39ffbb)
- [jan kaláb](https://www.jankalab.com/)

## Media
![3D preview of the sculpture](https://zenbauhaus.vercel.app/image27.jpg)
*3D preview matched to the original technical drawings.*
- embed: [open](https://sketchfab.com/models/e136d0a11db84dddb65485134a39ffbb/embed?autostart=0) — *Interactive turntable — drag to orbit, scroll to zoom.*
![](https://zenbauhaus.vercel.app/reel_720.mp4)
*Final reel cut.*
