import type { Metadata } from "next"

// Shared metadata for the trainer and every drill under it. A drill with
// its own layout (glance) overrides this.
export const metadata: Metadata = {
  title: "eye trainer — small drills for eye, ear and hand",
  description:
    "Free browser drills by Eliáš Bauer: read a proportion, match a colour, balance a composition, draw a circle in one stroke, hear a few cents of pitch, keep a beat when the click stops. Each isolates one judgement and gets harder as you get better.",
}

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
