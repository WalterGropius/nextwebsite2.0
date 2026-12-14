"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "motion/react"
import { Menu, Search, X } from "lucide-react"
import { useT } from "@/lib/i18n/provider"
import { LangThemeSwitcher } from "./lang-theme-switcher"
import { openPalette } from "./palette-host"

// "o mně" lives at /landing, which is already the brand-mark
// destination — keeping it as a separate link is redundant.
const navLinks = [
  { href: "/portfolio-s", key: "nav.work" },
  { href: "/reel", key: "nav.reel" },
  { href: "/sketchfab", key: "nav.3d" },
  { href: "/art", key: "nav.art" },
  { href: "/cv", key: "nav.cv" },
  // `wide`: only in the inline desktop row when there is room for them
  // (the Czech labels fill it sooner); always in the mobile menu.
  { href: "/blog", key: "nav.blog", wide: true },
  { href: "/games", key: "nav.play", wide: true },
  { href: "/more", key: "nav.more" },
  { href: "/contact", key: "nav.contact" },
]

// The magnifier opens the search palette (also on cmd/ctrl+K and "/").
function SearchButton({ compact = false }: { compact?: boolean }) {
  const t = useT()
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label={t("nav.search")}
      title={`${t("nav.search")} (ctrl K)`}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex h-9 w-9 items-center justify-center transition-transform hover:-translate-y-0.5"
      style={{ color: "var(--ink)" }}
    >
      <Search size={compact ? 18 : 20} strokeWidth={2.2} style={{ filter: "url(#ink-wobble)" }} />
    </button>
  )
}

export function Navigation() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const t = useT()
  const pathname = usePathname()
  // On /landing the desktop nav links are hidden while the user is
  // still on the hero. As soon as the bar turns translucent
  // (isScrolled === true ~40px down) the links fade in to the left
  // of the LangThemeSwitcher.
  const isLanding = pathname === "/landing" || pathname === "/"

  const roles = [
    t("hero.role.0"),
    t("hero.role.1"),
    t("hero.role.2"),
    t("hero.role.3"),
    t("hero.role.4"),
  ]
  const [roleIdx, setRoleIdx] = useState(0)
  useEffect(() => {
    const i = setInterval(
      () => setRoleIdx((n) => (n + 1) % roles.length),
      2400,
    )
    return () => clearInterval(i)
  }, [roles.length])

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      setIsScrolled(y > 40)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [isOpen])

  const showLinks = !isLanding || isScrolled

  return (
    <>
      <nav
        // z-[60] so the bar (and its close X) always sits above the
        // mobile menu overlay (z-[55]) and the landing hero (z-40).
        className="fixed inset-x-0 top-0 z-[60] transition-all duration-500"
        style={{
          padding: isScrolled ? "0.75rem 0" : "1.25rem 0",
          background: isScrolled
            ? "color-mix(in srgb, var(--surface-dark) 78%, transparent)"
            : "transparent",
          backdropFilter: isScrolled ? "blur(20px) saturate(110%)" : "none",
          WebkitBackdropFilter: isScrolled ? "blur(20px) saturate(110%)" : "none",
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6">
          {/* Wordmark and role ticker are direct children of the row so
              only the ticker can shrink. They used to share one min-w-0
              box, which the inline links could squeeze below the
              wordmark's own width on tablets — the links overlapped it. */}
            <Link
              href="/"
              className="shrink-0 whitespace-nowrap text-base transition-transform hover:-translate-y-0.5"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--ink)",
                fontWeight: 600,
              }}
            >
              zenbauhaus
            </Link>
            {/* Cycling role — hand-written aside next to the wordmark.
                Shrinks into the available space between the logo and
                the nav links, with a soft fade-out mask on the trailing
                edge so a long role just clips gracefully. */}
            <div
              // With the inline links showing, there's only room for a
              // clipped fragment of the role — hide it unless very wide.
              className={`relative hidden h-[1.2em] min-w-0 flex-1 items-center overflow-hidden text-xs sm:flex sm:text-sm ${showLinks ? "lg:hidden 2xl:flex" : ""}`}
              aria-live="polite"
              style={{
                WebkitMaskImage:
                  "linear-gradient(90deg, #000 0, #000 calc(100% - 28px), transparent 100%)",
                maskImage:
                  "linear-gradient(90deg, #000 0, #000 calc(100% - 28px), transparent 100%)",
              }}
            >
              <span
                aria-hidden
                className="mr-2 select-none"
                style={{ color: "var(--ink)", opacity: 0.35 }}
              >
                *
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={roleIdx}
                  initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }}
                  animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: "-110%", opacity: 0, filter: "blur(6px)" }}
                  transition={{ type: "spring", stiffness: 180, damping: 22 }}
                  className="inline-block whitespace-nowrap"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--ink)",
                    letterSpacing: "0.12em",
                    opacity: 0.7,
                  }}
                >
                  {roles[roleIdx]}
                </motion.span>
              </AnimatePresence>
            </div>

          {/* gap-4 is shared with the icon switcher inside
              LangThemeSwitcher so the rhythm between every right-side
              element is the same. On /landing the links are hidden
              until the user scrolls past the hero CTAs — they fade
              in to the left of the always-visible switcher. */}
          <div className="hidden shrink-0 items-center gap-4 lg:flex">
            <AnimatePresence initial={false}>
              {showLinks && (
                <motion.div
                  key="nav-links"
                  initial={{ opacity: 0, x: 12, filter: "blur(6px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, x: 12, filter: "blur(6px)" }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-center gap-[0.8rem]"
                >
                  {navLinks.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      className={`relative whitespace-nowrap text-[0.85rem] transition-transform hover:-translate-y-0.5 ${"wide" in l && l.wide ? "hidden min-[1340px]:inline-block" : ""}`}
                      style={{
                        fontFamily: "var(--font-display)",
                        color: "var(--ink)",
                        fontWeight: 600,
                      }}
                    >
                      {t(l.key)}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
            <SearchButton />
            <LangThemeSwitcher />
          </div>

          <div className="flex items-center gap-1 lg:hidden">
            <SearchButton compact />
            <LangThemeSwitcher compact />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="relative z-[60] flex h-10 w-10 items-center justify-center"
              style={{ color: "var(--ink)" }}
              aria-label={t("nav.toggleMenu")}
            >
              {isOpen ? (
                <X
                  size={30}
                  strokeWidth={2.6}
                  style={{ filter: "url(#ink-wobble-strong)" }}
                />
              ) : (
                <Menu
                  size={30}
                  strokeWidth={2.6}
                  style={{ filter: "url(#ink-wobble-strong)" }}
                />
              )}
            </button>
          </div>
        </div>

        {/* Inked rule under nav once scrolled */}
        {isScrolled && (
          <div
            className="pointer-events-none absolute inset-x-6 bottom-0 opacity-30"
            style={{ color: "var(--ink)" }}
          >
            <div
              style={{
                height: 1.2,
                background: "currentColor",
                filter: "url(#ink-wobble)",
              }}
            />
          </div>
        )}
      </nav>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            // z-[55] — above the landing-page hero (z-40), but below
            // the fixed <nav> bar itself (z-50) so the close (X)
            // button on top stays clickable.
            // The overlay scrolls; the inner column is margin-centred, so
            // the list sits in the middle when it fits and starts under the
            // bar (never above it) on short or landscape screens.
            className="fixed inset-0 z-[55] flex flex-col overflow-y-auto px-8 pt-16 lg:hidden"
            style={{
              background:
                "color-mix(in srgb, var(--surface-dark) 97%, transparent)",
            }}
          >
            <div className="m-auto flex flex-col items-center gap-1 py-4">
            {navLinks.map((l, i) => (
              <motion.div
                key={l.href}
                initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 16 }}
                transition={{
                  type: "spring",
                  stiffness: 200,
                  damping: 24,
                  delay: 0.05 + i * 0.06,
                }}
              >
                <Link
                  href={l.href}
                  onClick={() => setIsOpen(false)}
                  className="block"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--ink)",
                    // Sized by viewport height so nine links fit a phone
                    // without the first one sliding under the bar.
                    fontSize: "clamp(1.5rem, 5.2vh, 3rem)",
                    lineHeight: 1.1,
                    paddingBlock: "clamp(2px, 0.7vh, 8px)",
                  }}
                >
                  {t(l.key)}
                </Link>
              </motion.div>
            ))}
            {/* Tiny aside — only the curious notice it */}
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="og-note"
              style={{ marginTop: "clamp(1rem, 5vh, 3rem)" }}
            >
              {t("nav.mobile.easter")}
            </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
