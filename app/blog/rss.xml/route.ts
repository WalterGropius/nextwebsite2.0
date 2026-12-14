import { readFileSync } from "fs"
import { join } from "path"
import { SITE_URL, AUTHOR } from "@/lib/site"

// The notebook as an RSS 2.0 feed: English titles and excerpts, newest
// first. Built once at build time from public/blogs.json.
export const dynamic = "force-static"

type Loc = string | Record<string, string | undefined> | undefined
type Post = { id?: string; date?: string; title?: Loc; excerpt?: Loc; tags?: Loc }

const en = (v: Loc) => (typeof v === "string" ? v : (v?.en ?? ""))
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

export function GET() {
  let posts: Post[] = []
  try {
    const raw: unknown = JSON.parse(readFileSync(join(process.cwd(), "public", "blogs.json"), "utf8"))
    if (Array.isArray(raw)) posts = raw as Post[]
  } catch {
    /* unreadable file: an empty feed is still a valid feed */
  }
  posts = posts
    .filter((p) => p && p.id && p.date)
    .sort((a, b) => ((a.date as string) < (b.date as string) ? 1 : -1))

  const items = posts
    .map((p) => {
      const url = `${SITE_URL}/blog/${p.id}`
      const date = new Date(`${p.date}T09:00:00Z`)
      const cats = en(p.tags)
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => `      <category>${esc(t)}</category>`)
        .join("\n")
      return [
        "    <item>",
        `      <title>${esc(en(p.title))}</title>`,
        `      <link>${url}</link>`,
        `      <guid isPermaLink="true">${url}</guid>`,
        Number.isNaN(date.getTime()) ? "" : `      <pubDate>${date.toUTCString()}</pubDate>`,
        `      <description>${esc(en(p.excerpt))}</description>`,
        cats,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n")
    })
    .join("\n")

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>zenbauhaus: the notebook</title>
    <link>${SITE_URL}/blog</link>
    <atom:link href="${SITE_URL}/blog/rss.xml" rel="self" type="application/rss+xml" />
    <description>What broke, what ${esc(AUTHOR)} measured, and lately more of what he cares about.</description>
    <language>en</language>
${items}
  </channel>
</rss>
`
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
