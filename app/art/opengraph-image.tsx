import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: art"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "art",
    note: "A photographic art book in fourteen series: surfaces, landscape, the weird, decay, and more.",
  })
}
