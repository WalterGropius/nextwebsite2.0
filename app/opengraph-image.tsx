import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus"

export default function Image() {
  return ogCard({
    kicker: "eliáš bauer / prague",
    title: "zenbauhaus",
    note: "Creative technologist. Systems, messy problems, code: VR/AR, real-time 3D, AI.",
  })
}
