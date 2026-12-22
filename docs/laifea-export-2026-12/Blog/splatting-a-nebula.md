---
type: blog
source: public/blogs.json
id: splatting-a-nebula
slug: splatting-a-nebula
url: https://zenbauhaus.vercel.app/blog/splatting-a-nebula
title: "you can't photograph a nebula"
date: "2026-08-25"
image: 
site_tags: "craft, rendering"
tags:
  - website
  - blog
---

> Blog · 2026-08-25 · craft, rendering
> Live page: https://zenbauhaus.vercel.app/blog/splatting-a-nebula · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
COLMAP can't solve a gas cloud — there are no corners to match. So I skipped structure-from-motion, exported the camera poses straight from Blender, and proved the export with a reprojection check.
<!-- /sync -->

## Body
<!-- sync:body:en -->
Every gaussian-splat tutorial opens the same way: shoot photos, run **COLMAP**, get camera poses. I built a procedural emission nebula in Blender, and that first step is simply impossible. Structure-from-motion recovers poses by matching corner features between views. A cloud of gas has no corners. There is nothing to match.

So I skipped SfM entirely.

## the poses were never unknown

COLMAP exists to *recover* something I already had. I placed those cameras. So I exported them straight out of Blender in both conventions a trainer might ask for — `transforms.json` for nerfstudio, `sparse/0/` text for COLMAP — from the same 240 renders, with one flip between them:

```python
BCAM2CV = Matrix(((1,0,0),(0,-1,0),(0,0,-1)))   # OpenGL -> OpenCV
R_w2c = BCAM2CV @ rot.transposed()
```

The seed point cloud isn't an SfM product either. 192,067 points sampled from the nebula's own density field, coloured by evaluating the material's colour ramp in Python. The optimiser starts from ground truth instead of from a guess.

## verify the export, not the intention

A camera-convention bug is silent. The data stays well-formed, training runs to completion, and the result is mush. You cannot review your way to confidence about a transposed matrix.

So I projected all 192k points through the exported pose and compared them against the actual rendered frame: **100%** in front of the camera, **100%** inside the frame, projected centroid within **9.9 px** of the render's luminance-weighted centroid. That number is the proof the OpenGL→OpenCV flip is correct.

## the setting that mattered

`cull-alpha-thresh` defaults to 0.1, which prunes thin gas out of existence. At **0.005** the nebula survives: **34.6 dB** PSNR on held-out views.

I predicted the drop from 192k seeds to 105k gaussians was over-pruning, and planned a fix. The metric disagreed — it had discarded redundant seeds, not nebula. The instinct was reasonable; the measurement overruled it, which is the whole reason to measure.

Photogrammetry can only capture what has corners. Synthesise the subject and the poses are yours already — all you owe is proof you exported them correctly.
<!-- /sync -->
