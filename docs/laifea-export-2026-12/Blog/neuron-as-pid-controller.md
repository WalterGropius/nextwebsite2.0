---
type: blog
source: public/blogs.json
id: neuron-as-pid-controller
slug: neuron-as-pid-controller
url: https://zenbauhaus.vercel.app/blog/neuron-as-pid-controller
title: "a neuron as a pid controller"
date: "2026-01-17"
image: 
site_tags: "research, neural nets"
tags:
  - website
  - blog
---

> Blog · 2026-01-17 · research, neural nets
> Live page: https://zenbauhaus.vercel.app/blog/neuron-as-pid-controller · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
what if the neuron's membrane potential were a pid controller output? a whitepaper and a simulation — not a result — about smuggling control theory into neural nets.
<!-- /sync -->

## Body
<!-- sync:body:en -->
the artificial neuron hasn't changed much since 1958: weighted sum, nonlinearity, done. it has no clock, no history, no opinion about what happened a millisecond ago. my current research obsession — the **temporal gated network** — starts from a different atom.

## the temporal gate

replace the neuron with a **temporal gate**: its membrane potential is the output of a **pid controller**. proportional, integral, derivative — present, past, trend. that single swap makes the unit natively temporal: it integrates history and anticipates change without bolting an lstm onto the side. when the potential crosses a threshold, the gate fires a discrete spike, and spike frequency carries the signal — **temporal coding** instead of continuous activations.

## no global teacher

second move: the pid gains (kp, ki, kd) aren't fixed and aren't set by backpropagation. each gate runs a tiny loop of **localized reinforcement learning** that tunes its own gains against a local error signal. synapses between gates learn via **stdp** — spike-timing-dependent plasticity, the timing of who fired before whom. no global gradient, no synchronized pass; the network learns the way an anthill computes: everywhere at once, cheaply. and because communication is spikes, computation is **event-driven and sparse** — a silent gate costs nothing.

## what this is and isn't

honesty section. this is a whitepaper and a python simulation, not a result. no benchmark, no comparison table. the roadmap: simulation → analog circuits (a pid controller is a very comfortable analog citizen) → arranging those circuits into a reconfigurable **"living fpga"**. that last step might take a decade, or might be nonsense. i keep exactly one "unsolvable" project running at a time, on purpose — it's the ignition source that keeps the practical work honest.

## why bother

because control theory has spent a century learning to keep systems stable, adaptive, and self-correcting — and neural nets have mostly ignored it. smuggling a pid controller into the neuron is a bet that the shortest path to adaptive machines is a better atom, not a bigger pile.

steal from the discipline next door. they've usually already solved your problem.
<!-- /sync -->

## Related in KB
- [[Temporal Gated Network]]
