import type { Metadata } from "next"
import { NotFoundSheet } from "@/components/not-found-sheet"

export const metadata: Metadata = {
  title: "page not found",
  description: "This page was never drawn. The rest of the notebook is still here.",
  robots: { index: false },
}

export default function NotFound() {
  return <NotFoundSheet />
}
