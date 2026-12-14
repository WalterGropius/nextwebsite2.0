import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: cv"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "cv",
    note: "Experience, capabilities, education and speaking of a CTO and creative technologist.",
  })
}
