import { readFileSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { join, normalize } from "node:path"
import { pick, type Localized } from "@/lib/i18n/localize"
import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: work"

type Project = { id: number | string; title?: Localized; description?: Localized; date?: string; image?: string }

function projects(): Project[] {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "public", "portfolio.json"), "utf8")) as Project[]
  } catch {
    return []
  }
}

// Every project's card is drawn once, at build time.
export function generateStaticParams() {
  return projects().map((p) => ({ id: String(p.id) }))
}

// The project's own picture from /public, cropped to the card's frame.
// The card renderer can't read webp, which is what most of them are, so
// sharp (the library next/image already uses) turns it into a JPEG.
async function picture(src?: string): Promise<string | null> {
  if (!src || !src.startsWith("/")) return null
  const pub = join(process.cwd(), "public")
  const file = normalize(join(pub, src))
  if (!file.startsWith(pub)) return null
  try {
    const sharp = (await import("sharp")).default
    const jpeg = await sharp(await readFile(file))
      .resize(644, 1060, { fit: "cover", position: "top" })
      .jpeg({ quality: 80 })
      .toBuffer()
    return `data:image/jpeg;base64,${jpeg.toString("base64")}`
  } catch {
    return null
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const project = projects().find((p) => String(p.id) === id)
  const kicker = project?.date ? `work / ${project.date}` : "work"
  const card = {
    kicker,
    title: pick(project?.title, "en") || "work",
    note: pick(project?.description, "en"),
  }
  // No picture, or one that can't be read: the plain card.
  return ogCard({ ...card, image: await picture(project?.image) })
}
