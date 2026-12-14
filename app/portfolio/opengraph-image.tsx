import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: portfolio"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "portfolio",
    note: "Selected work across VR/AR, 3D, creative technology and design.",
  })
}
