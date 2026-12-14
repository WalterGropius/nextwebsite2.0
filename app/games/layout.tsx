import type { Metadata } from "next"

// Shared metadata for the trainer and every drill under it. A drill with
// its own layout (glance) overrides this.
export const metadata: Metadata = {
  title: "eye trainer — small drills for eye, hand, ear and head",
  description:
    "Free browser drills by Eliáš Bauer: read a proportion, cut a line at the golden section, match a colour, draw a circle in one stroke, hear a few cents of pitch, name an interval, tune a string by ear, keep a beat when the click stops, think a few moves ahead. Each isolates one judgement and gets harder as you get better.",
}

export default function GamesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
