---
type: blog
source: public/blogs.json
id: move-the-camera-not-the-world
slug: move-the-camera-not-the-world
url: https://zenbauhaus.vercel.app/blog/move-the-camera-not-the-world
title: "move the camera, not the world"
date: "2026-08-24"
image: 
site_tags: "craft, rendering"
tags:
  - website
  - blog
---

> Blog · 2026-08-24 · craft, rendering
> Live page: https://zenbauhaus.vercel.app/blog/move-the-camera-not-the-world · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
The hero splat on this site rebuilt every one of its 327,000 gaussians every frame — not because it moved, but because I moved it. Orbiting the camera costs a sort. Rotating the mesh costs a rebuild.
<!-- /sync -->

## Body
<!-- sync:body:en -->
The hero on this site is a gaussian splat — white flowers in light mode (**327k** splats), a dust nebula in dark mode (**52k**). It tilts with your pointer, or with your phone's gyro. It also ran hot on every machine I tried, and the profiler pointed nowhere obvious: no long tasks, no leaks, just a GPU that never got to rest.

## the line that explained it

Spark, the splat renderer, treats two kinds of change very differently. A camera move is cheap — it triggers a re-sort, the WASM radix sort the whole library is built around. A *mesh* move is not. `SplatMesh.update()` begins with

```js
let updated = transform.update(this)
```

and any change to the mesh's world matrix makes that true. That bumps the generator version, and a bumped version makes the renderer re-accumulate every splat that frame.

My parallax rotated the group holding the mesh. So nearly every frame was a full rebuild — up to 327k splats, sixty times a second — to express a motion the camera could have expressed for the price of a sort.

## same motion, other side

Swinging the scene by (x, y) and orbiting the camera by (−x, −y) are the same relative motion. The picture is identical; only the side of the equation changes. I put a URL switch between the two modes on one build and counted generator bumps:

- rotating the mesh: **0.86 per frame**
- orbiting the camera: **0**

## the lerp that never lands

That should have been the end of it. It wasn't. With the pointer untouched, the counter still ticked: **3 more bumps in 5 idle seconds**.

The parallax eases toward its target with a damped lerp, `x += (target − x) · a`. That curve approaches the target forever and never arrives. Spark compares transforms with exact equality, so a value drifting by a billionth is still "moving". The scene never settled — it just moved too little to see.

Fix: once the step drops below `1e-4`, snap to the target and stop writing entirely until the target moves again. Idle bumps: **0**.

## the bytes nobody could see

The dark capture had one more trap. Its spherical harmonics — view-dependent colour — force the same regeneration on *camera* moves, so the orbit alone wouldn't have saved it. A diffuse dust cloud gains nothing visible from view-dependent colour, and those SH bands were **1.41 MB of a 2.09 MB** file. Stripped: **0.67 MB**, a 68% cut, and the orbit finally cost what it should.

## the same shape, elsewhere

Once I knew the pattern I found it twice more. The paper grain behind every page redrew on a permanent animation loop — throttled to 18 fps of drawing, but waking every frame on every route. It now draws once and repaints only on resize or theme change. The contact radar at the foot of the landing page swept from the moment it mounted, while you were still reading the hero. It now animates only when it's on screen.

The check that closed it: two full-page screenshots six seconds apart, diffed. Black everywhere except the nav's deliberate role rotation.

## the lesson

Nothing here was a bug in the usual sense. Every line did exactly what it said. The cost lived in *which object* I asked to change, and in a number that was close enough for my eyes but not for `===`.

Two habits came out of it. Before animating anything, ask which side of the transform is cheap to move. And never let an easing curve run unbounded against a system that compares exactly — snap, then go quiet.
<!-- /sync -->
