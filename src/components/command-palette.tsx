"use client"

// The search palette. One box that reaches every page, project, notebook
// post, art series and drill, plus a few switches (theme, language).
// Opened with cmd/ctrl+K, with "/" when nothing is being typed, or from
// the magnifier in the nav. This file is loaded on first open only (see
// palette-host.tsx), so none of it sits in the shared bundle.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"
import { DRILLS } from "@/games/registry"

type Kind = "page" | "drill" | "work" | "post" | "art" | "do"

type Entry = {
  kind: Kind
  title: Localized
  hint?: Localized
  href?: string
  run?: () => void
}

const C = {
  placeholder: { en: "search the site", cs: "hledej na webu", fr: "chercher sur le site" },
  empty: { en: "nothing by that name.", cs: "nic takového tu není.", fr: "rien de ce nom." },
  loading: { en: "fetching the index", cs: "načítám rejstřík", fr: "chargement de l'index" },
  keys: {
    en: "↑↓ move · enter open · esc close",
    cs: "↑↓ výběr · enter otevřít · esc zavřít",
    fr: "↑↓ choisir · entrée ouvrir · échap fermer",
  },
  close: { en: "close search", cs: "zavřít hledání", fr: "fermer la recherche" },
  kind: {
    page: { en: "page", cs: "stránka", fr: "page" },
    drill: { en: "drill", cs: "dril", fr: "exercice" },
    work: { en: "project", cs: "projekt", fr: "projet" },
    post: { en: "notebook", cs: "zápisník", fr: "carnet" },
    art: { en: "art", cs: "umění", fr: "art" },
    do: { en: "do", cs: "udělej", fr: "faire" },
  },
  theme: { en: "switch light / dark", cs: "přepnout světlý / tmavý", fr: "basculer clair / sombre" },
  random: { en: "a random drill", cs: "náhodný dril", fr: "un exercice au hasard" },
} as const

const PAGES: Entry[] = [
  { kind: "page", href: "/landing", title: { en: "home", cs: "domů", fr: "accueil" } },
  {
    kind: "page",
    href: "/portfolio-s",
    title: { en: "work", cs: "práce", fr: "travaux" },
    hint: { en: "every project", cs: "všechny projekty", fr: "tous les projets" },
  },
  {
    kind: "page",
    href: "/blog",
    title: { en: "notebook", cs: "zápisník", fr: "carnet" },
    hint: { en: "blog, writing", cs: "blog, texty", fr: "blog, textes" },
  },
  {
    kind: "page",
    href: "/games",
    title: { en: "eye trainer", cs: "trénink oka", fr: "entraîne ton œil" },
    hint: { en: "play, games, drills", cs: "hry, drily", fr: "jeux, exercices" },
  },
  {
    kind: "page",
    href: "/more",
    title: { en: "more", cs: "víc", fr: "plus" },
    hint: { en: "now, taste, off the record", cs: "teď, vkus, mimo záznam", fr: "maintenant, goûts, hors micro" },
  },
  { kind: "page", href: "/art", title: { en: "art", cs: "umění", fr: "art" } },
  { kind: "page", href: "/reel", title: { en: "reel", cs: "showreel", fr: "reel" } },
  {
    kind: "page",
    href: "/sketchfab",
    title: { en: "3d models", cs: "3d modely", fr: "modèles 3d" },
    hint: { en: "sketchfab", cs: "sketchfab", fr: "sketchfab" },
  },
  { kind: "page", href: "/cv", title: { en: "cv", cs: "životopis", fr: "cv" } },
  { kind: "page", href: "/contact", title: { en: "contact", cs: "kontakt", fr: "contact" } },
  {
    kind: "page",
    href: "/experiments/ink",
    title: { en: "ink", cs: "tuš", fr: "encre" },
    hint: { en: "experiment, fluid, webgpu", cs: "experiment, tekutina, webgpu", fr: "expérience, fluide, webgpu" },
  },
  {
    kind: "page",
    href: "/experiments/flow",
    title: { en: "flow", cs: "proud", fr: "flux" },
    hint: { en: "experiment, particles, webgpu", cs: "experiment, částice, webgpu", fr: "expérience, particules, webgpu" },
  },
  {
    kind: "page",
    href: "/boids",
    title: { en: "boids", cs: "boids", fr: "boids" },
    hint: { en: "experiment, flock", cs: "experiment, hejno", fr: "expérience, nuée" },
  },
]

const LANGS: Array<{ code: string; label: string }> = [
  { code: "en", label: "english" },
  { code: "cs", label: "česky" },
  { code: "fr", label: "français" },
]

// Lowercase and strip accents, so "zivot" finds "život".
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")

type Remote = { href: string; title: Localized; hint?: Localized }
let remoteCache: { work: Remote[]; posts: Remote[]; art: Remote[] } | null = null

export default function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const { lang, setLang } = useI18n()
  const { resolvedTheme, setTheme } = useTheme()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const [remote, setRemote] = useState(remoteCache)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const listRef = useRef<HTMLUListElement | null>(null)
  const p = useCallback((l: Localized | undefined) => pick(l, lang), [lang])

  // Projects, posts and art come from one small prerendered file.
  useEffect(() => {
    if (remoteCache) return
    let dead = false
    fetch("/api/site-index")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data || dead) return
        remoteCache = {
          work: Array.isArray(data.work) ? data.work : [],
          posts: Array.isArray(data.posts) ? data.posts : [],
          art: Array.isArray(data.art) ? data.art : [],
        }
        setRemote(remoteCache)
      })
      .catch(() => {})
    return () => {
      dead = true
    }
  }, [])

  const entries = useMemo<Entry[]>(() => {
    const drills: Entry[] = DRILLS.map((d) => ({ kind: "drill", href: d.href, title: d.title, hint: d.sub }))
    const actions: Entry[] = [
      {
        kind: "do",
        title: C.random,
        run: () => router.push(DRILLS[Math.floor(Math.random() * DRILLS.length)].href),
      },
      { kind: "do", title: C.theme, run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark") },
      ...LANGS.filter((l) => l.code !== lang).map<Entry>((l) => ({
        kind: "do",
        title: l.label,
        hint: { en: "language", cs: "jazyk", fr: "langue" },
        run: () => setLang(l.code),
      })),
    ]
    const of = (kind: Kind, list: Remote[] | undefined): Entry[] =>
      (list ?? []).map((r) => ({ kind, href: r.href, title: r.title, hint: r.hint }))
    return [
      ...PAGES,
      ...drills,
      ...of("work", remote?.work),
      ...of("post", remote?.posts),
      ...of("art", remote?.art),
      ...actions,
    ]
  }, [remote, lang, resolvedTheme, router, setLang, setTheme])

  const results = useMemo(() => {
    const tokens = fold(query).split(/\s+/).filter(Boolean)
    if (tokens.length === 0) {
      // Nothing typed: the doors, the drills, and the newest few of the rest.
      const head = (kind: Kind, n: number) => entries.filter((e) => e.kind === kind).slice(0, n)
      return [...head("page", 6), ...head("post", 4), ...head("work", 4), ...head("drill", 4), ...head("do", 2)]
    }
    const scored: Array<{ e: Entry; score: number }> = []
    for (const e of entries) {
      // Match against every language's title, so a Czech visitor can type
      // the English name of a project and still find it.
      const titles =
        typeof e.title === "string" ? [e.title] : (Object.values(e.title).filter(Boolean) as string[])
      const title = fold(titles.join(" "))
      const shown = fold(p(e.title))
      const rest = fold(`${p(e.hint)} ${p(C.kind[e.kind])}`)
      let score = 0
      let ok = true
      for (const tok of tokens) {
        if (shown.startsWith(tok)) score += 6
        else if (new RegExp(`(^|[^a-z0-9])${tok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(title)) score += 4
        else if (title.includes(tok)) score += 3
        else if (rest.includes(tok)) score += 1
        else {
          ok = false
          break
        }
      }
      if (ok) scored.push({ e, score })
    }
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, 30)
      .map((s) => s.e)
  }, [entries, query, p])

  useEffect(() => setActive(0), [query])

  const go = useCallback(
    (e: Entry | undefined) => {
      if (!e) return
      onClose()
      if (e.run) e.run()
      else if (e.href) router.push(e.href)
    },
    [onClose, router],
  )

  // Keys are taken in the capture phase and stopped there, so a drill
  // underneath that listens for arrows, digits or Enter never sees them.
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      ev.stopPropagation()
      if (ev.key === "Escape") {
        ev.preventDefault()
        onClose()
      } else if (ev.key === "ArrowDown") {
        ev.preventDefault()
        setActive((i) => (results.length ? (i + 1) % results.length : 0))
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault()
        setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0))
      } else if (ev.key === "Enter") {
        ev.preventDefault()
        go(results[active])
      } else if (ev.key === "Tab") {
        // One field, one list: keep focus in the box.
        ev.preventDefault()
      }
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [results, active, go, onClose])

  // Focus the field, lock the page behind, give focus back on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = overflow
      before?.focus?.()
    }
  }, [])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" })
  }, [active])

  return (
    <div
      className="fixed inset-0 z-[9500] flex items-start justify-center px-3 pt-[10vh] sm:px-6 sm:pt-[14vh]"
      style={{ background: "color-mix(in srgb, var(--surface-dark) 72%, transparent)", backdropFilter: "blur(6px)" }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={p(C.placeholder)}
        className="relative w-full"
        // The site's root font size grows with the viewport (up to 34px), so
        // the box is capped in pixels and its type is set in small rems.
        style={{ fontFamily: "var(--font-display)", maxWidth: 760 }}
      >
        {/* The inked frame is its own layer so the wobble never blurs the text. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: "var(--surface-dark)",
            border: "1.5px solid var(--ink)",
            boxShadow: "6px 7px 0 color-mix(in srgb, var(--ink) 14%, transparent)",
            filter: "url(#ink-wobble)",
          }}
        />
        <div className="relative flex items-center gap-3"
          style={{ padding: "10px 18px" }}>
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="shrink-0"
            width="22"
            height="22"
            fill="none"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeLinecap="round"
            style={{ filter: "url(#ink-wobble)" }}
          >
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5 21 21" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={p(C.placeholder)}
            role="combobox"
            aria-expanded="true"
            aria-controls="zb-palette-list"
            aria-activedescendant={results[active] ? `zb-palette-${active}` : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:opacity-45"
            style={{ color: "var(--ink)", fontFamily: "var(--font-display)", fontSize: "max(18px, 0.95rem)" }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={p(C.close)}
            className="flex shrink-0 items-center justify-center uppercase"
            style={{ color: "var(--text-muted)", letterSpacing: "0.14em", fontSize: 12, width: 44, height: 44 }}
          >
            esc
          </button>
        </div>
        <div
          aria-hidden
          className="relative"
          style={{ margin: "0 18px", height: 1.2, background: "var(--ink)", opacity: 0.35, filter: "url(#ink-wobble)" }}
        />
        <ul
          ref={listRef}
          id="zb-palette-list"
          role="listbox"
          className="relative overflow-y-auto overscroll-contain"
          style={{ maxHeight: "min(52vh, 460px)", padding: "8px 10px" }}
        >
          {results.length === 0 && (
            <li style={{ color: "var(--text-muted)", padding: "18px 12px", fontSize: "max(15px, 0.7rem)" }}>
              {remote || query.trim() === "" ? p(C.empty) : `${p(C.loading)}…`}
            </li>
          )}
          {results.map((e, i) => {
            const on = i === active
            return (
              <li
                key={`${e.kind}-${e.href ?? p(e.title)}`}
                id={`zb-palette-${i}`}
                data-i={i}
                role="option"
                aria-selected={on}
                onPointerMove={() => setActive(i)}
                onClick={() => go(e)}
                className="flex cursor-pointer items-baseline gap-3"
                style={{
                  minHeight: 44,
                  padding: "9px 12px",
                  background: on ? "color-mix(in srgb, var(--ink) 9%, transparent)" : "transparent",
                  color: "var(--ink)",
                }}
              >
                <span
                  className="shrink-0 uppercase"
                  style={{ width: 84, fontSize: 11, letterSpacing: "0.16em", color: "var(--text-muted)" }}
                >
                  {p(C.kind[e.kind])}
                </span>
                <span className="min-w-0 flex-1">
                  <span style={{ fontSize: "max(17px, 0.72rem)", lineHeight: 1.2 }}>{p(e.title)}</span>
                  {e.hint && (
                    <span
                      className="hidden align-baseline sm:inline"
                      style={{ color: "var(--text-muted)", marginLeft: 12, fontSize: "max(13px, 0.5rem)" }}
                    >
                      {p(e.hint).length > 64 ? `${p(e.hint).slice(0, 62)}…` : p(e.hint)}
                    </span>
                  )}
                </span>
                <span aria-hidden className="shrink-0" style={{ opacity: on ? 1 : 0, color: "var(--vermilion)" }}>
                  →
                </span>
              </li>
            )
          })}
        </ul>
        <div
          className="relative hidden uppercase sm:block"
          style={{ padding: "4px 20px 12px", fontSize: 11, letterSpacing: "0.16em", color: "var(--text-muted)" }}
        >
          {p(C.keys)}
        </div>
      </div>
    </div>
  )
}
