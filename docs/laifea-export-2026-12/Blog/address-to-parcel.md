---
type: blog
source: public/blogs.json
id: address-to-parcel
slug: address-to-parcel
url: https://zenbauhaus.vercel.app/blog/address-to-parcel
title: "address to parcel"
date: "2025-11-08"
image: 
site_tags: "engineering, data"
tags:
  - website
  - blog
---

> Blog · 2025-11-08 · engineering, data
> Live page: https://zenbauhaus.vercel.app/blog/address-to-parcel · Backlink: [[Website — Master Index]]

## Excerpt
<!-- sync:excerpt:en -->
Building on the Czech cadastre is not an API problem, it is a terms-of-use problem. Here is what it actually takes to turn an address into a parcel legally.
<!-- /sync -->

## Body
<!-- sync:body:en -->
A user types an address. I need a parcel from the Czech cadastre, **ČÚZK**. Between those two facts sits more plumbing than anyone expects.

## step one: an address is not coordinates

The cadastre speaks in parcels, not street names. So first I **forward-geocode**: the address goes to a geocoding API that returns a position, a bounding box, and a regional hierarchy — country, region, municipality, street. Czech input matters, so declension and diacritics have to survive the trip. Only then do I have a point to ask the cadastre about.

## step two: the terms are the hard part

The ČÚZK REST API to cadastre data is **free**, but the conditions are strict and worth reading twice. It **does not serve personal data**. The data is **informative only**. There is no SLA — updates land in roughly 10 to 120 minutes, sometimes hours, and every response carries the timestamp of its last refresh.

Crucially: the API is **not for bulk harvesting**. Misuse of cadastre data can be classed as an offence with a fine up to 100,000 CZK. Authentication is an ApiKey tied to a verified identity, and — the line that shapes the whole architecture — the key **must never live on the client device**. Every call is proxied server-side.

## step three: caching and limits

There is a hard call ceiling per time window; exceed it and calls are simply refused until the window resets. So I cache aggressively and honestly: parcels for a few minutes, codebooks for a day. A per-IP rate limiter sits in front, backed by Redis, failing **open** if Redis is unreachable so the app degrades instead of dying.

The cadastre is not a database you scrape. It is a public register you are a guest in. Build like a guest.
<!-- /sync -->
