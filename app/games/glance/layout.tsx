import type { Metadata } from "next"

const TITLE = "glance — reading-fluency drills"
const DESCRIPTION =
  "A word flashes, half as long each time you read it right. Then whole lines, a page that erases itself as you read, and a timed read an AI checks. Works on a page of your own book."

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/games/glance" },
  openGraph: {
    title: `${TITLE} | zenbauhaus`,
    description: DESCRIPTION,
    url: "/games/glance",
    type: "website",
    siteName: "zenbauhaus",
    // the trainer's card (app/games/opengraph-image.tsx)
    images: [{ url: "/games/opengraph-image", width: 1200, height: 630, alt: "zenbauhaus: eye trainer" }],
  },
  twitter: { card: "summary_large_image", title: `${TITLE} | zenbauhaus`, description: DESCRIPTION },
}

export default function GlanceLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
