import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: work"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "work",
    note: "Every project: VR/AR, real-time 3D, AI, web, and the odd impossible thing.",
  })
}
