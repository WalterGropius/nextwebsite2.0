---
type: blog
source: public/blogs.json
id: faces-to-cameras
slug: faces-to-cameras
url: https://zenbauhaus.vercel.app/blog/faces-to-cameras
title: "every face becomes a camera"
date: "2026-05-31"
image: 
site_tags: "craft, xr"
tags:
  - website
  - blog
---

> Blog · 2026-05-31 · craft, xr
> Live page: https://zenbauhaus.vercel.app/blog/faces-to-cameras · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
A tiny Blender script that turns any mesh into a camera rig for gaussian splat capture.
<!-- /sync -->

## Body
<!-- sync:body:en -->
I kept hitting the same wall capturing objects for **gaussian splatting**: I needed dozens of camera angles, evenly spread around the subject, all pointing at it, with no two views accidentally bunched up. Doing that by hand in Blender is miserable.

So I wrote a script that does the obvious thing: take a mesh, and turn **every face into a camera**.

## the trick

Add an icosphere around your subject and the geometry does the hard part for you. An icosphere's faces are near-uniformly distributed over a sphere — which is exactly the viewpoint distribution a splat pipeline wants. Subdivide once for ~80 cameras, twice for ~320. Each face becomes a camera sitting at the face centre, aimed inward at the object's centre.

Then it binds one camera per timeline frame, so the whole capture is a single **Render Animation**:

```
Render > Render Animation   (Ctrl+F12)
```

Out comes `frame_0001.png`, `frame_0002.png`, … — one image per camera, in a numbered sequence that COLMAP and every splat trainer expects.

## why faces, not a turntable

A turntable gives you one ring of views at one height. Splats hate that — the reconstruction gets a fat equator and starves at the poles. Mesh faces give you full spherical coverage for free, and you control density by subdividing instead of fiddling with keyframes.

It's about thirty lines of `bmesh` plus `to_track_quat` to aim each camera. The whole thing is on github: [blender-export-gs.py](https://github.com/WalterGropius/zenbauhaus_scripts/blob/main/blender-export-gs.py).

## the gotcha

A perfect icosphere puts every camera at the same radius, perfectly centred. COLMAP usually solves that fine, but if your reconstruction comes out sparse, jitter the radius a little or drop the focal length for more overlap between neighbours. Overlap is what the structure-from-motion step eats.

Drop a mesh around a thing, run the script, render. The boring tools are the ones that ship.
<!-- /sync -->
