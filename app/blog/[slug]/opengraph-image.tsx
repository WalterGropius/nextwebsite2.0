import { readFileSync } from "node:fs"
import { join } from "node:path"
import { pick, type Localized } from "@/lib/i18n/localize"
import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: the notebook"

type Post = { id: string; title?: Localized; date?: string; excerpt?: Localized }

function posts(): Post[] {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "public", "blogs.json"), "utf8")) as Post[]
  } catch {
    return []
  }
}

// Every post's card is drawn once, at build time.
export function generateStaticParams() {
  return posts().map((p) => ({ slug: p.id }))
}

function shortDate(s?: string) {
  const d = s ? new Date(s) : null
  if (!d || Number.isNaN(d.getTime())) return ""
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).toLowerCase()
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = posts().find((p) => p.id === slug)
  const date = shortDate(post?.date)
  return ogCard({
    kicker: date ? `notebook / ${date}` : "notebook",
    title: pick(post?.title, "en") || "the notebook",
    note: pick(post?.excerpt, "en"),
  })
}
