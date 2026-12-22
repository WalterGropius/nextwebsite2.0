import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: the notebook"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "the notebook",
    note: "Hard stories from real builds: what broke, what it cost, what I do differently now.",
  })
}
