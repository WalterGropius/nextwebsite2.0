"use client"

// Lately — the landing's proof of life. The three newest notebook
// entries, a door to the trainer, and the values in the order I keep
// them. The landing stays statement → proof → invitation; this is the
// part of the proof that isn't client work.

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { motion, useInView } from "motion/react"
import { MotionText } from "./motion-text"
import { InkLine } from "./ink-line"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"

interface Post {
  id: string
  title: Localized
  date: string
  excerpt: Localized
  tags?: Localized
}

const C = {
  title0: { en: "from the", cs: "ze", fr: "du" },
  title1: { en: "notebook", cs: "zápisníku", fr: "carnet" },
  sub: {
    en: "What broke, what I measured, and lately more of what I care about.",
    cs: "Co se rozbilo, co jsem změřil a poslední dobou víc toho, na čem mi záleží.",
    fr: "Ce qui a cassé, ce que j'ai mesuré, et depuis peu ce à quoi je tiens.",
  },
  allPosts: { en: "all posts", cs: "všechny zápisky", fr: "tous les billets" },
  play: {
    en: "train your eye, hand, ear and head",
    cs: "potrénuj oko, ruku, ucho a hlavu",
    fr: "entraîne l'œil, la main, l'oreille et la tête",
  },
  more: { en: "the off-the-record half", cs: "neoficiální půlka", fr: "la moitié officieuse" },
  values: { en: "values, in this order", cs: "hodnoty, v tomhle pořadí", fr: "valeurs, dans cet ordre" },
} satisfies Record<string, Localized>

// Zero-indexed on purpose: that is how the list sits in my own notes.
const VALUES: Localized[] = [
  { en: "humility", cs: "pokora", fr: "humilité" },
  { en: "perseverance", cs: "vytrvalost", fr: "persévérance" },
  { en: "curiosity", cs: "zvídavost", fr: "curiosité" },
  { en: "creativity", cs: "tvořivost", fr: "créativité" },
  { en: "honesty", cs: "poctivost", fr: "honnêteté" },
  { en: "courage", cs: "odvaha", fr: "courage" },
  { en: "altruism", cs: "altruismus", fr: "altruisme" },
  { en: "compassion", cs: "soucit", fr: "compassion" },
  { en: "solidarity", cs: "solidarita", fr: "solidarité" },
  { en: "family", cs: "rodina", fr: "famille" },
]

function formatDate(s: string) {
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return s.toLowerCase()
  return `${d.getFullYear()} · ${String(d.getMonth() + 1).padStart(2, "0")}`
}

const display = { fontFamily: "var(--font-display)" } as const

export function Lately() {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.15 })
  const { lang } = useI18n()
  const [posts, setPosts] = useState<Post[]>([])

  useEffect(() => {
    let alive = true
    // Not /blogs.json: that file carries every post body. This endpoint
    // is the three newest entries only, prerendered at build time.
    fetch("/api/latest-posts")
      .then((r) => r.json())
      .then((data: Post[]) => {
        if (alive && Array.isArray(data)) setPosts(data.slice(0, 3))
      })
      .catch(() => {
        /* no posts: the section still shows its doors and the values */
      })
    return () => {
      alive = false
    }
  }, [])

  const doors = [
    { href: "/blog", label: pick(C.allPosts, lang) },
    { href: "/games", label: pick(C.play, lang) },
    { href: "/more", label: pick(C.more, lang) },
  ]

  return (
    <section id="lately" className="relative py-20 sm:py-32" ref={ref}>
      <div className="section-container">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-[1fr_2fr] md:gap-16">
          <div className="md:sticky md:top-32 md:self-start">
            <h2
              className="text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.92]"
              style={{ ...display, color: "var(--ink)" }}
            >
              <MotionText text={pick(C.title0, lang)} split="word" from="up" />
              <br />
              <MotionText
                text={pick(C.title1, lang)}
                split="word"
                from="up"
                delay={0.2}
                className="ink-underline"
              />
            </h2>
            <p
              className="mt-5 max-w-xs text-base"
              style={{ ...display, color: "var(--text-muted)", lineHeight: 1.5 }}
            >
              {pick(C.sub, lang)}
            </p>
          </div>

          <div style={{ color: "var(--ink)" }}>
            <div className="opacity-60">
              <InkLine fade={false} thickness={1.1} />
            </div>

            <ul className="flex flex-col">
              {posts.map((p, i) => (
                <motion.li
                  key={p.id}
                  initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
                  animate={
                    inView
                      ? { opacity: 1, y: 0, filter: "blur(0px)" }
                      : { opacity: 0, y: 16, filter: "blur(8px)" }
                  }
                  transition={{ type: "spring", stiffness: 180, damping: 24, delay: 0.1 + i * 0.09 }}
                  className="border-b py-6"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <Link href={`/blog/${p.id}`} className="group block">
                    <div
                      className="mb-1.5 text-xs uppercase tracking-[0.3em]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {formatDate(p.date)}
                      {p.tags && <>&nbsp;*&nbsp;{pick(p.tags, lang)}</>}
                    </div>
                    <h3
                      className="text-2xl sm:text-3xl"
                      style={{ ...display, color: "var(--ink)", lineHeight: 1.05 }}
                    >
                      <span className="ink-underline-hover">{pick(p.title, lang)}</span>
                    </h3>
                    <p
                      className="mt-2 line-clamp-2 max-w-2xl text-base"
                      style={{ ...display, color: "var(--text-muted)", lineHeight: 1.5 }}
                    >
                      {pick(p.excerpt, lang)}
                    </p>
                  </Link>
                </motion.li>
              ))}
            </ul>

            <div
              className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm uppercase"
              style={{ ...display, letterSpacing: "0.14em" }}
            >
              {doors.map((d) => (
                <Link key={d.href} href={d.href} className="group inline-flex items-baseline gap-2" style={{ color: "var(--ink)" }}>
                  <span className="ink-underline-hover">{d.label}</span>
                  <span aria-hidden className="inline-block transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-14">
              <h3
                className="mb-4 text-xs uppercase tracking-[0.3em]"
                style={{ color: "var(--text-muted)" }}
              >
                {pick(C.values, lang)}
              </h3>
              <ol
                className="flex flex-wrap gap-x-6 gap-y-2 text-xl sm:text-2xl"
                style={{ ...display, color: "var(--ink)", lineHeight: 1.1 }}
              >
                {VALUES.map((v, i) => (
                  <li key={i} className="flex items-baseline gap-2">
                    <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                      {i}
                    </span>
                    <span>{pick(v, lang)}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
