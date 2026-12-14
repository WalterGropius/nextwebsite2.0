import type { Metadata } from "next"

const TITLE = "eye trainer — small drills for eye, hand, ear and head"
const DESCRIPTION =
  "Free browser drills by Eliáš Bauer: read a proportion, cut a line at the golden section, match a colour, draw a circle in one stroke, hear a few cents of pitch, name an interval, tune a string by ear, keep a beat when the click stops, think a few moves ahead. Each isolates one judgement and gets harder as you get better."

// Metadata for the trainer hub. Each drill has a small layout of its own
// (see ./meta.ts) with its own title and description on top of this.
export const metadata: Metadata = {
  title: { default: TITLE, template: "%s | zenbauhaus" },
  description: DESCRIPTION,
  openGraph: {
    title: "eye trainer | zenbauhaus",
    description: DESCRIPTION,
    url: "/games",
    type: "website",
    siteName: "zenbauhaus",
    // the picture comes from ./opengraph-image.tsx
  },
  twitter: { card: "summary_large_image", title: "eye trainer | zenbauhaus", description: DESCRIPTION },
}

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
