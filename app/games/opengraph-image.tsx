import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: eye trainer"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus / play",
    title: "eye trainer",
    note: "Small drills for the eye, the hand, the ear and the head. Free, in the browser.",
  })
}
