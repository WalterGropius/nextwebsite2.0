"use client"

import { useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import { motion } from "motion/react"
import { ArrowLeft } from "lucide-react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { Navigation } from "@/components/navigation"
import { PageLoader } from "@/components/page-loader"
import { MotionText } from "@/components/motion-text"
import { InkLine } from "@/components/ink-line"
import { useI18n } from "@/lib/i18n/provider"
import { pick, type Localized } from "@/lib/i18n/localize"
import { WorkWithMe } from "@/components/work-with-me"

interface Post {
  id: string
  title: Localized
  date: string
  excerpt: Localized
  tags?: Localized
  image?: string | null
  body: Localized
}

// Sites a post may show in a frame. A link to one of them that ends in
// "?embed" becomes the thing itself, with the link as its caption, so the
// Markdown stays readable anywhere that only shows links.
const FRAMES = ["https://ng.zenbau.haus/"]

function BodyLink({ href = "", children }: { href?: string; children?: React.ReactNode }) {
  if (!href.endsWith("?embed") || !FRAMES.some((f) => href.startsWith(f))) return <a href={href}>{children}</a>
  return (
    <span className="my-8 block">
      <iframe
        src={href}
        title={typeof children === "string" ? children : "nandgrad"}
        loading="lazy"
        allow="clipboard-write; web-share"
        className="block h-[530px] w-full sm:h-[500px]"
        style={{ border: "2px solid var(--ink)", borderRadius: 2 }}
      />
      <span className="mt-2 block text-sm italic">
        * <a href={href.replace("?embed", "")}>{children}</a>
      </span>
    </span>
  )
}

function formatDate(s: string) {
  const d = new Date(s)
  if (Number.isNaN(d.getTime())) return s.toLowerCase()
  return `${d.getFullYear()} · ${String(d.getMonth() + 1).padStart(2, "0")}`
}

export default function BlogPostPage() {
  const params = useParams()
  const slug = String(params?.slug ?? "")
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const { lang, t } = useI18n()

  useEffect(() => {
    fetch("/blogs.json")
      .then((r) => r.json())
      .then((data: Post[]) => setPosts(Array.isArray(data) ? data : []))
      .catch(() => setPosts([]))
      .finally(() => setLoading(false))
  }, [])

  const post = posts.find((p) => p.id === slug) ?? null
  const next = useMemo(() => {
    if (!post) return null
    const sorted = posts.slice().sort((a, b) => (a.date < b.date ? 1 : -1))
    const i = sorted.findIndex((p) => p.id === post.id)
    return sorted[(i + 1) % sorted.length] ?? null
  }, [posts, post])

  return (
    <PageLoader>
      <main className="min-h-screen" style={{ background: "var(--surface-dark)" }}>
        <Navigation />
        <article
          className="section-container pb-24 pt-28 sm:pt-32"
          style={{ position: "relative", zIndex: 35 }}
        >
          <Link
            href="/blog"
            className="mb-6 inline-flex items-center gap-2 text-sm uppercase tracking-[0.3em]"
            style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}
          >
            <ArrowLeft size={14} className="ink-icon" />
            <span className="ink-underline-hover">{t("blog.allPosts")}</span>
          </Link>

          {loading ? (
            <p style={{ color: "var(--text-muted)", fontFamily: "var(--font-display)" }}>{t("common.loading")}</p>
          ) : !post ? (
            <p style={{ color: "var(--vermilion)", fontFamily: "var(--font-display)" }}>{t("blog.notFound")}</p>
          ) : (
            <>
              <header className="mb-10 max-w-3xl">
                <div
                  className="mb-3 text-xs uppercase tracking-[0.3em]"
                  style={{ color: "var(--text-muted)" }}
                >
                  {formatDate(post.date)}
                  {post.tags && (
                    <>&nbsp;*&nbsp;<span>{pick(post.tags, lang)}</span></>
                  )}
                </div>
                <h1
                  className="text-[clamp(2.4rem,5.5vw,4.4rem)] leading-[1.02]"
                  style={{ fontFamily: "var(--font-display)", color: "var(--ink)" }}
                >
                  <MotionText text={pick(post.title, lang)} split="word" stagger={0.04} from="up" />
                </h1>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.9, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-6 text-lg sm:text-xl"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-display)",
                    lineHeight: 1.55,
                  }}
                >
                  {pick(post.excerpt, lang)}
                </motion.p>
              </header>

              <div className="mb-10 opacity-50" style={{ color: "var(--ink)" }}>
                <InkLine fade={false} thickness={1.2} />
              </div>

              <section
                className="prose-md max-w-3xl text-base sm:text-lg"
                style={{
                  color: "var(--text-muted)",
                  fontFamily: "var(--font-display)",
                  lineHeight: 1.65,
                }}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: BodyLink }}>
                  {pick(post.body, lang)}
                </ReactMarkdown>
              </section>

              {next && (
                <div className="mt-16 max-w-3xl">
                  <div
                    className="mb-3 text-xs uppercase tracking-[0.3em]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    * {t("blog.next")}
                  </div>
                  <Link
                    href={`/blog/${next.id}`}
                    className="text-2xl sm:text-3xl"
                    style={{
                      fontFamily: "var(--font-display)",
                      color: "var(--ink)",
                      lineHeight: 1.1,
                    }}
                  >
                    <span className="ink-underline-hover">{pick(next.title, lang)}</span>
                  </Link>
                </div>
              )}

              <WorkWithMe from="blog" />
            </>
          )}
        </article>
      </main>
    </PageLoader>
  )
}
