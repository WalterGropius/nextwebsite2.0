import { readFileSync } from "fs"
import { join } from "path"
import { NextResponse } from "next/server"

// Titles of every project and notebook post, for the search palette.
// portfolio.json and blogs.json carry full bodies (well over a megabyte
// together); the palette needs a few dozen bytes per entry, so this is
// rendered once at build time and served as a small static file, and the
// palette only asks for it the first time it is opened.
export const dynamic = "force-static"

type Loc = string | Record<string, string | undefined> | undefined

function three(v: Loc) {
  if (!v) return { en: "" }
  if (typeof v === "string") return { en: v }
  return { en: v.en ?? "", cs: v.cs, fr: v.fr }
}

function read<T>(file: string): T[] {
  try {
    const data: unknown = JSON.parse(readFileSync(join(process.cwd(), "public", file), "utf8"))
    return Array.isArray(data) ? (data as T[]) : []
  } catch {
    return []
  }
}

export function GET() {
  const work = read<{ id?: number | string; title?: Loc; tags?: Loc; date?: string }>("portfolio.json")
    .filter((p) => p && p.id !== undefined)
    .map((p) => ({ href: `/work/${p.id}`, title: three(p.title), hint: three(p.tags), date: p.date ?? "" }))

  const posts = read<{ id?: string; title?: Loc; tags?: Loc; date?: string }>("blogs.json")
    .filter((p) => p && p.id)
    .sort((a, b) => ((a.date ?? "") < (b.date ?? "") ? 1 : -1))
    .map((p) => ({ href: `/blog/${p.id}`, title: three(p.title), hint: three(p.tags), date: p.date ?? "" }))

  const art = read<{ id?: string; title?: Loc; medium?: Loc }>("art.json")
    .filter((s) => s && s.id)
    .map((s) => ({ href: `/art/${s.id}`, title: three(s.title), hint: three(s.medium), date: "" }))

  return NextResponse.json({ work, posts, art })
}
