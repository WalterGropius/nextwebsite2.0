import { readFileSync } from "fs"
import { join } from "path"
import { NextResponse } from "next/server"

// The three newest notebook entries, without their bodies. blogs.json
// carries every post body (hundreds of KB) and the landing only needs
// three titles, so this is rendered once at build time and served as a
// small static file.
export const dynamic = "force-static"

type Raw = { id?: string; date?: string; title?: unknown; excerpt?: unknown; tags?: unknown }

export function GET() {
  let posts: Raw[] = []
  try {
    const raw: unknown = JSON.parse(readFileSync(join(process.cwd(), "public", "blogs.json"), "utf8"))
    if (Array.isArray(raw)) {
      posts = (raw as Raw[])
        .filter((p) => p && p.id && p.date)
        .sort((a, b) => ((a.date as string) < (b.date as string) ? 1 : -1))
        .slice(0, 3)
        .map(({ id, title, date, excerpt, tags }) => ({ id, title, date, excerpt, tags }))
    }
  } catch {
    /* unreadable file: an empty list, and the section shows only its doors */
  }
  return NextResponse.json(posts)
}
