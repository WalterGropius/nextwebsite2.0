import type { Metadata } from 'next'
import { readFileSync } from 'fs'
import { join } from 'path'
import { pick, type Localized } from '@/lib/i18n/localize'

type Post = {
  id: string
  title?: Localized
  excerpt?: Localized
}

function getPosts(): Post[] {
  try {
    const raw = readFileSync(join(process.cwd(), 'public', 'blogs.json'), 'utf8')
    return JSON.parse(raw) as Post[]
  } catch {
    return []
  }
}

// Every post is rendered at build time. On Vercel the files in /public are
// not there when a page renders on demand, so a post left out of this list
// would get the fallback title below.
export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.id }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const post = getPosts().find((p) => p.id === slug)
  if (!post) {
    return { title: 'Writing' }
  }
  const title = pick(post.title, 'en') || 'Writing'
  const description = pick(post.excerpt, 'en')
  return {
    title,
    description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      title: `${title} | zenbauhaus`,
      description,
      url: `/blog/${slug}`,
      type: 'article',
    },
    // The share picture is drawn by opengraph-image.tsx in this folder.
    twitter: {
      card: 'summary_large_image',
      title: `${title} | zenbauhaus`,
      description,
    },
  }
}

export default function BlogPostLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
