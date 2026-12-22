---
type: blog
source: public/blogs.json
id: boids-on-a-database
slug: boids-on-a-database
url: https://zenbauhaus.vercel.app/blog/boids-on-a-database
title: "boids on a database"
date: "2025-09-14"
image: 
site_tags: "architecture, simulation"
tags:
  - website
  - blog
---

> Blog · 2025-09-14 · architecture, simulation
> Live page: https://zenbauhaus.vercel.app/blog/boids-on-a-database · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
I put per-agent flocking state into a synced database. SpacetimeDB became the authoritative brain of the swarm, and the rules got stranger than the sim.
<!-- /sync -->

## Body
<!-- sync:body:en -->
I have been obsessed with **boids** for years. Three rules — separation, alignment, cohesion — and a flock appears out of nothing. Usually you run it in a single loop on one machine. This time I did something perverse: I made **SpacetimeDB** the authoritative state of every agent.

## the swarm lives in tables

Each boid is a row. Position, velocity, heading — all persisted. The simulation step is a **reducer** that reads the flock, computes the next frame, and writes it back. Clients never own the truth; they **subscribe** to the tables and render whatever the database says.

That inversion sounds harmless until you meet the constraints.

## reducers must be deterministic

No filesystem. No network. No timers. **No random.** For a flocking sim that last one stings — jitter is how you break symmetry. So randomness has to become state you seed and advance yourself, deterministically, or it does not belong in the reducer at all.

Reducers are also **transactional and return nothing**. You cannot ask a reducer for the next frame. You mutate, and then you read the tables back through a subscription. The loop is split across a boundary that a normal game loop never has.

## the traps

Auto-increment IDs are **not sequential** — gaps are normal, so I could not use them to order agents. And the classic mistake: you build the tables and the reducer, publish, and nothing moves. The client was never wired to **call** the reducer. Backend perfect, swarm frozen.

Putting simulation state in a synced DB is absurd on paper. But now any browser that subscribes sees the same flock, live, with no netcode of my own. The database is the netcode.

Constraints do not kill a simulation. They tell you where its real shape is.
<!-- /sync -->

## Related in KB
- [[stdboids]]
