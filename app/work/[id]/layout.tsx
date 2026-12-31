import type { Metadata } from 'next'
import { readFileSync } from 'fs'
import { join } from 'path'
import { pick, type Localized } from '@/lib/i18n/localize'

type Project = {
  id: number | string
  title?: Localized
  description?: Localized
  image?: string
}

function getProjects(): Project[] {
  try {
    const raw = readFileSync(join(process.cwd(), 'public', 'portfolio.json'), 'utf8')
    return JSON.parse(raw) as Project[]
  } catch {
    return []
  }
}

// Every project page is rendered at build time. On Vercel the files in
// /public are not there when a page renders on demand, so a project left
// out of this list would get the fallback title below.
export function generateStaticParams() {
  return getProjects().map((p) => ({ id: String(p.id) }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const project = getProjects().find((p) => String(p.id) === id)
  if (!project) {
    return { title: 'Work' }
  }
  const title = pick(project.title, 'en') || 'Work'
  const description = pick(project.description, 'en').slice(0, 200)
  return {
    title,
    description,
    alternates: { canonical: `/work/${id}` },
    openGraph: {
      title: `${title} | zenbauhaus`,
      description,
      url: `/work/${id}`,
    },
    // The share picture is drawn by opengraph-image.tsx in this folder.
    twitter: {
      card: 'summary_large_image',
      title: `${title} | zenbauhaus`,
      description,
    },
  }
}

export default function WorkLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
