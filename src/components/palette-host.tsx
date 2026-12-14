"use client"

// Always mounted, almost free: a key listener and nothing else until the
// palette is first asked for. cmd/ctrl+K toggles it; "/" opens it when
// the visitor isn't typing somewhere; anything on the page can open it by
// dispatching the `zb:palette` event (the nav's magnifier does).

import { useEffect, useState } from "react"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"

const CommandPalette = dynamic(() => import("./command-palette"), { ssr: false })

export const openPalette = () => window.dispatchEvent(new Event("zb:palette"))

function typingSomewhere() {
  const el = document.activeElement as HTMLElement | null
  if (!el) return false
  const tag = el.tagName
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable
}

export function PaletteHost() {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      } else if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !typingSomewhere()) {
        e.preventDefault()
        setOpen(true)
      }
    }
    const onAsk = () => setOpen(true)
    window.addEventListener("keydown", onKey)
    window.addEventListener("zb:palette", onAsk)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("zb:palette", onAsk)
    }
  }, [])

  // Arriving somewhere closes it.
  useEffect(() => setOpen(false), [pathname])

  return open ? <CommandPalette onClose={() => setOpen(false)} /> : null
}
