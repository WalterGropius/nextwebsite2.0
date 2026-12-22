// One drill's own tab title, description and share text, taken from its
// card in app/more/labs.ts. Each drill's layout.tsx calls this with its
// folder name; without it every drill would carry the hub's title.

import type { Metadata } from "next"
import { pick } from "@/lib/i18n/localize"
import { LAB_LINKS } from "../more/labs"

export function drillMetadata(slug: string): Metadata {
  const href = `/games/${slug}`
  const lab = LAB_LINKS.find((l) => l.href === href)
  if (!lab) return {}
  const title = `${lab.title} — eye trainer`
  const description = `${pick(lab.sub, "en")} One of the free browser drills in Eliáš Bauer's eye trainer.`
  return {
    title,
    description,
    openGraph: {
      title: `${title} | zenbauhaus`,
      description,
      url: href,
      type: "website",
      siteName: "zenbauhaus",
      // the trainer's card (app/games/opengraph-image.tsx)
      images: [{ url: "/games/opengraph-image", width: 1200, height: 630, alt: "zenbauhaus: eye trainer" }],
    },
    twitter: { card: "summary_large_image", title: `${title} | zenbauhaus`, description },
  }
}
