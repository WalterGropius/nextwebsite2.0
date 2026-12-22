---
type: project
source: public/portfolio.json
id: 58
slug: fakturka
url: https://zenbauhaus.vercel.app/work/58
title: "Fakturka"
date: "2026"
image: /work/fakturka.webp
link: https://fakturagen.vercel.app
site_tags: "Web Design, Tooling"
tags:
  - website
  - project
---

> Project · 2026 · **Web Design, Tooling**
> Live page: https://zenbauhaus.vercel.app/work/58 · Backlink: [[Website — Master Index]]

![](https://zenbauhaus.vercel.app/work/fakturka.webp)

## Summary
<!-- sync:description:en -->
A free Czech invoice generator that runs entirely in the browser: it fills in the customer from the business register by company number, adds a QR payment code and prints a clean A4 PDF. No accounts and no database — invoices never leave the device. It can also read old PDF invoices back in. Open source, MIT.
<!-- /sync -->

## Details
<!-- sync:body:en -->
## the idea
a freelancer's invoice needs four things: the customer's details, the items, a way to pay and a PDF. **Fakturka** does that in three steps with a live A4 preview, and keeps everything in the browser's own storage — no account, no database, nothing sent to a server.

## what runs where
the IBAN and the czech **QR Platba** code are computed locally from the account number. the single call out is a thin proxy to ARES, the public business register, which fills in a company's name, address and tax id from its company number — it exists only because the browser can't call the register directly, and it stores nothing.

## reading old invoices
czech invoices are two-column: supplier left, customer right. flatten the text and the two get mixed. so the importer works with the **coordinates** of the text: it reads the parties in vertical bands and the item table by its header columns, and copes with letter-spaced headings. import is idempotent — a hash of the content plus the invoice number — so loading the same PDF twice changes nothing.

## two small lessons
- *the invoice is paper.* before 1.0, dark mode printed light text on a white page. the document now has its own fixed palette, independent of the app theme.
- the tests include a whole round trip: a fixture is the recorded output of the PDF reader over an invoice the app itself printed, so export and import can't drift apart.

v1.0.0 shipped in september 2026.
<!-- /sync -->

## Links
- [main link](https://fakturagen.vercel.app)
- [try it](https://fakturagen.vercel.app)
- [source](https://github.com/WalterGropius/fakturagen)
