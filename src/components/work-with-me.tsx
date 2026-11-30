"use client"

// WorkWithMe — the quiet invitation at the end of a project page or a
// notebook entry. A reader who got that far used to hit a dead end.

import Link from "next/link"
import { InkLine } from "./ink-line"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"

const C = {
  work: {
    en: "got something like this that needs building?",
    cs: "máš něco podobného, co je potřeba postavit?",
    fr: "tu as quelque chose de ce genre à construire ?",
  },
  blog: {
    en: "want this kind of attention on your problem?",
    cs: "chceš takovouhle pozornost pro svůj problém?",
    fr: "tu veux ce genre d'attention sur ton problème ?",
  },
} satisfies Record<string, Localized>

export function WorkWithMe({ from }: { from: keyof typeof C }) {
  const { lang, t } = useI18n()
  return (
    <aside className="mt-16 max-w-3xl">
      <div className="mb-6 opacity-50" style={{ color: "var(--ink)" }}>
        <InkLine fade={false} thickness={1.2} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <p
          className="max-w-md text-xl sm:text-2xl"
          style={{ fontFamily: "var(--font-display)", color: "var(--ink)", lineHeight: 1.15 }}
        >
          {pick(C[from], lang)}
        </p>
        <Link href="/contact" className="btn-primary group">
          <span>{t("hero.cta")}</span>
          <span
            aria-hidden
            className="inline-block transition-transform duration-300 group-hover:translate-x-1"
            style={{ filter: "url(#ink-wobble)" }}
          >
            →
          </span>
        </Link>
      </div>
    </aside>
  )
}
