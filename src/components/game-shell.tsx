"use client"

import { type ReactNode, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { Navigation } from "@/components/navigation"
import { PageLoader } from "@/components/page-loader"
import { InkLine } from "@/components/ink-line"
import { useI18n, useT } from "@/lib/i18n/provider"
import { pick } from "@/lib/i18n/localize"
import { neighbours } from "@/games/registry"
import { dayKey, readLog, streakOf } from "@/lib/trainer"

const C = {
  all: { en: "all drills", cs: "všechny drily", fr: "tous les exercices" },
  prev: { en: "before", cs: "předchozí", fr: "précédent" },
  next: { en: "next", cs: "další", fr: "suivant" },
  logged: { en: "on your card", cs: "zapsáno na kartu", fr: "noté sur ta carte" },
  today: { en: "today", cs: "dnes", fr: "aujourd'hui" },
  streak: { en: "days running", cs: "dní v řadě", fr: "jours de suite" },
} as const

// GameShell — the small frame every trainer page sits in: the site nav,
// the surface, a way back, a title and a short blurb. The drill itself
// goes in `children`. On a drill page it also adds the previous / next
// drill at the foot, and a seal that stamps in when a run is logged.
export function GameShell({
  title,
  blurb,
  children,
}: {
  title: string
  blurb: string
  children: ReactNode
}) {
  const t = useT()
  const { lang } = useI18n()
  const pathname = usePathname() ?? ""
  const href = pathname.replace(/\/$/, "")
  const isDrill = href.startsWith("/games/")
  const around = isDrill ? neighbours(href) : null

  return (
    <PageLoader>
      <main
        className="relative min-h-screen"
        style={{ background: "var(--surface-dark)" }}
      >
        <Navigation />

        <section
          // Extra room at the foot of a drill, so the run seal in the
          // corner never sits on the previous / next links.
          className={`section-container relative pt-28 sm:pt-32 ${isDrill ? "pb-32" : "pb-16"}`}
          style={{ zIndex: 35 }}
        >
          <Link
            href={isDrill ? "/games" : "/more"}
            className="mb-6 inline-flex items-center gap-2 text-sm uppercase tracking-[0.3em]"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-display)",
            }}
          >
            <ArrowLeft size={14} className="ink-icon" />
            <span className="ink-underline-hover">{isDrill ? pick(C.all, lang) : t("nav.more")}</span>
          </Link>

          <h1
            className="text-[clamp(2.4rem,6vw,5rem)] leading-[0.9]"
            style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
          >
            {title}
          </h1>
          <p
            className="mt-3 max-w-2xl text-sm sm:text-base"
            style={{
              color: "var(--text-muted)",
              fontFamily: "var(--font-display)",
            }}
          >
            {blurb}
          </p>

          <div className="mt-8 mb-8 opacity-50" style={{ color: "var(--ink)" }}>
            <InkLine fade={false} thickness={1.2} />
          </div>

          {children}

          {around && (
            <nav
              aria-label={pick(C.all, lang)}
              className="mt-16"
              style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
            >
              <div className="mb-5 opacity-30">
                <InkLine fade={false} thickness={1.2} />
              </div>
              <div className="flex items-start justify-between gap-6">
                <Link href={around.prev.href} className="group flex min-h-11 flex-col items-start">
                  <span
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    <ArrowLeft size={12} className="ink-icon" />
                    {pick(C.prev, lang)}
                  </span>
                  <span className="ink-underline-hover text-lg sm:text-xl">{pick(around.prev.title, lang)}</span>
                </Link>
                <Link href={around.next.href} className="group flex min-h-11 flex-col items-end text-right">
                  <span
                    className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {pick(C.next, lang)}
                    <ArrowRight size={12} className="ink-icon" />
                  </span>
                  <span className="ink-underline-hover text-lg sm:text-xl">{pick(around.next.title, lang)}</span>
                </Link>
              </div>
            </nav>
          )}
        </section>

        {isDrill && <RunSeal />}
      </main>
    </PageLoader>
  )
}

// A vermilion seal that stamps into the corner when a run is written to
// the log: today's count inside, the streak underneath. It tells the
// visitor the trainer is keeping score without getting in the way.
function RunSeal() {
  const { lang } = useI18n()
  const [seal, setSeal] = useState<{ today: number; streak: number; at: number } | null>(null)

  useEffect(() => {
    let timer = 0
    const onRun = () => {
      const log = readLog()
      const now = Date.now()
      const key = dayKey(now)
      setSeal({ today: log.filter((r) => dayKey(r.t) === key).length, streak: streakOf(log, now), at: now })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSeal(null), 5000)
    }
    window.addEventListener("trainer:run", onRun)
    return () => {
      window.removeEventListener("trainer:run", onRun)
      window.clearTimeout(timer)
    }
  }, [])

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed z-[58] flex items-center gap-3"
      style={{ right: 18, bottom: 18, fontFamily: "var(--font-display)" }}
    >
      <AnimatePresence>
        {seal && (
          <motion.div
            key={seal.at}
            initial={{ opacity: 0, scale: 1.5, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: -8 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 22 }}
            className="flex items-center gap-3"
          >
            <span className="text-right leading-tight" style={{ color: "var(--ink)", fontSize: "max(15px, 0.6rem)" }}>
              {pick(C.logged, lang)}
              {seal.streak > 1 && (
                <>
                  <br />
                  <span style={{ color: "var(--text-muted)" }}>
                    {seal.streak} {pick(C.streak, lang)}
                  </span>
                </>
              )}
            </span>
            <span
              className="flex flex-col items-center justify-center"
              style={{
                width: "max(64px, 2.5rem)",
                height: "max(64px, 2.5rem)",
                borderRadius: "50%",
                border: "3px solid var(--vermilion)",
                color: "var(--vermilion)",
                background: "var(--surface-dark)",
                filter: "url(#ink-wobble)",
              }}
            >
              <span style={{ fontSize: "max(24px, 1rem)", lineHeight: 1 }}>{seal.today}</span>
              <span className="uppercase" style={{ fontSize: "max(9px, 0.3rem)", letterSpacing: "0.14em", lineHeight: 1.3 }}>
                {pick(C.today, lang)}
              </span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
