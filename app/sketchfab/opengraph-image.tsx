import { OG_SIZE, OG_TYPE, ogCard } from "@/lib/og-card"

export const size = OG_SIZE
export const contentType = OG_TYPE
export const alt = "zenbauhaus: 3d models"

export default function Image() {
  return ogCard({
    kicker: "zenbauhaus",
    title: "3d models",
    note: "Interactive 3D models and Gaussian splats: sculpture, scans and real-time experiments.",
  })
}
