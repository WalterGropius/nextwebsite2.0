import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: more"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "more",
    note: "What I'm on now, what I like, and what doesn't fit anywhere else.",
  })
}
