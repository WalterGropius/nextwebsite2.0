"use client"

// The 404: an ensō that draws itself around the number, a line saying
// what happened, and the doors that do exist.

import Link from "next/link"
import { Navigation } from "@/components/navigation"
import { PageLoader } from "@/components/page-loader"
import { openPalette } from "@/components/palette-host"
import { useI18n } from "@/lib/i18n/provider"
import { pick } from "@/lib/i18n/localize"

const C = {
  title: {
    en: "this page was never drawn.",
    cs: "tahle stránka se nikdy nenakreslila.",
    fr: "cette page n'a jamais été dessinée.",
  },
  body: {
    en: "The address is wrong, or the page has moved. The rest of the notebook is still here.",
    cs: "Adresa je špatně, nebo se stránka přestěhovala. Zbytek zápisníku tu pořád je.",
    fr: "L'adresse est fausse, ou la page a déménagé. Le reste du carnet est toujours là.",
  },
  search: { en: "search the site", cs: "hledat na webu", fr: "chercher sur le site" },
  doors: [
    { href: "/landing", label: { en: "home", cs: "domů", fr: "accueil" } },
    { href: "/portfolio-s", label: { en: "work", cs: "práce", fr: "travaux" } },
    { href: "/blog", label: { en: "notebook", cs: "zápisník", fr: "carnet" } },
    { href: "/games", label: { en: "eye trainer", cs: "trénink oka", fr: "entraîne ton œil" } },
    { href: "/more", label: { en: "more", cs: "víc", fr: "plus" } },
  ],
} as const

export function NotFoundSheet() {
  const { lang } = useI18n()
  return (
    <PageLoader>
      <main className="relative min-h-screen" style={{ background: "var(--surface-dark)" }}>
        <Navigation />
        <section
          className="section-container relative flex min-h-screen flex-col items-center justify-center pb-10 pt-24 text-center"
          style={{ zIndex: 35, fontFamily: "var(--font-display)", color: "var(--ink)" }}
        >
          <div className="relative" style={{ width: "min(46vw, 8.5rem)", aspectRatio: "1" }}>
            <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 size-full" fill="none">
              <path
                className="nf-enso"
                d="M146 42a78 78 0 1 0 30 44"
                pathLength={1}
                stroke="var(--ink)"
                strokeWidth="11"
                strokeLinecap="round"
                style={{ filter: "url(#ink-wobble)" }}
              />
            </svg>
            <p
              className="absolute inset-0 flex items-center justify-center leading-none"
              style={{ fontSize: "min(14vw, 2.6rem)", color: "var(--vermilion)" }}
            >
              404
            </p>
          </div>

          <h1 className="mt-6 text-[clamp(1.4rem,3.4vw,2.1rem)] leading-[1]">{pick(C.title, lang)}</h1>
          <p className="mt-3 max-w-xl text-sm" style={{ color: "var(--text-muted)", lineHeight: 1.5 }}>
            {pick(C.body, lang)}
          </p>

          <nav className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-1" aria-label="404">
            {C.doors.map((d) => (
              <Link key={d.href} href={d.href} className="ink-underline-hover inline-flex min-h-11 items-center text-base sm:text-lg">
                {pick(d.label, lang)}
              </Link>
            ))}
          </nav>
          <button type="button" onClick={openPalette} className="btn-primary mt-5">
            {pick(C.search, lang)}
          </button>
        </section>
        <style>{`
          .nf-enso { stroke-dasharray: 1; stroke-dashoffset: 1; animation: nf-draw 1.5s 0.25s cubic-bezier(0.6, 0, 0.2, 1) forwards; }
          @keyframes nf-draw { to { stroke-dashoffset: 0; } }
          @media (prefers-reduced-motion: reduce) { .nf-enso { animation: none; stroke-dashoffset: 0; } }
        `}</style>
      </main>
    </PageLoader>
  )
}
