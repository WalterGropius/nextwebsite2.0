import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: reel"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "reel",
    note: "VFX, 3D and creative-technology motion work.",
  })
}
