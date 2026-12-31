import type { Metadata } from 'next'
import { readFileSync } from 'fs'
import { join } from 'path'
import { pick, type Localized } from '@/lib/i18n/localize'

type Series = { id: string; title?: Localized; statement?: Localized; cover?: string }

function getAllSeries(): Series[] {
  try {
    const raw = readFileSync(join(process.cwd(), 'public', 'art.json'), 'utf8')
    return JSON.parse(raw) as Series[]
  } catch {
    return []
  }
}

// Every series is rendered at build time. On Vercel the files in /public
// are not there when a page renders on demand, so a series left out of
// this list would get the fallback title below.
export function generateStaticParams() {
  return getAllSeries().map((s) => ({ id: s.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const s = getAllSeries().find((s) => s.id === id)
  if (!s) return { title: 'Art' }
  const title = pick(s.title, 'en')
  const description = pick(s.statement, 'en').slice(0, 200)
  const image = s.cover ?? '/icons/share.png'
  return {
    title: `${title} · Art`,
    description,
    alternates: { canonical: `/art/${id}` },
    openGraph: {
      title: `${title} · Art | zenbauhaus`,
      description,
      url: `/art/${id}`,
      images: [{ url: image }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · Art | zenbauhaus`,
      description,
      images: [image],
    },
  }
}

export default function ArtSeriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
