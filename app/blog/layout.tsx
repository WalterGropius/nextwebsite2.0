import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Writing',
  description: 'Notes on building Sombra OS, creative technology, methodology, and the polymath problem.',
  alternates: {
    canonical: '/blog',
    types: { 'application/rss+xml': [{ url: '/blog/rss.xml', title: 'zenbauhaus: the notebook' }] },
  },
  openGraph: {
    title: 'Writing | zenbauhaus',
    description: 'Notes on creative technology, methodology, and the polymath problem.',
    url: '/blog',
  },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
