import { pageMetadata } from "@/lib/page-metadata"
import { getMedia, listArticles } from "@workspace/blog/queries"
import type { Metadata } from "next"
import { connection } from "next/server"

import { PostCards, type PostCard } from "@/components/blog-list"
import { articleMedia, blogSource, formatDate } from "@/lib/blog"
import { blogIntro, posts } from "@/components/blog-section"
import { PageHero } from "@/components/page-hero"

import hero from "../hero.module.css"

export const metadata: Metadata = pageMetadata({
  path: "/blog",
  title: "Blog | Onimisea",
  description: blogIntro,
})

/** Null while the blog has no database, or it cannot be read. */
async function latest(): Promise<{ articles: PostCard[]; failed: boolean }> {
  const source = blogSource()
  if (!source) return { articles: [], failed: false }
  try {
    const { articles } = await listArticles(source.client, { perPage: 24 })
    const media = articleMedia(
      await getMedia(source.client, articles.map((article) => article.featuredMediaId ?? article.featuredPosterId)),
      source.mediaBase,
    )
    return {
      failed: false,
      articles: articles.map((article) => {
        const featured = article.featuredMediaId ? media[article.featuredMediaId] : undefined
        const picture = featured?.kind === "image" ? featured : article.featuredPosterId ? media[article.featuredPosterId] : undefined
        return {
          id: article.slug,
          href: `/blog/${article.slug}`,
          title: article.title,
          summary: article.excerpt,
          published: { at: article.publishedAt, date: formatDate(article.publishedAt), readingMinutes: article.readingMinutes },
          image: picture ? { src: picture.url, alt: article.featuredAlt ?? "", unoptimized: true } : null,
        }
      }),
    }
  } catch (error) {
    console.error("The blog could not be read", error)
    return { articles: [], failed: true }
  }
}

// Summaries with no full article yet; the homepage links to these.
const summaries: PostCard[] = posts.map(({ id, title, summary, image }) => ({ id, title, summary, image }))

export default async function BlogPage() {
  // New posts appear without a new deployment.
  await connection()
  const { articles, failed } = await latest()

  return (
    <div data-scroll-gutter="" className="max-lg:[--scroll-trail-gutter:right]">
      <PageHero
        headingId="blog-heading"
        title={
          <>
            Building <span className={hero.accent}>WeFit and FashienOS</span>
          </>
        }
        description={blogIntro}
        action={{ href: "#posts", label: "Read the blog" }}
      />

      <div
        data-scroll-gutter=""
        className="grid gap-10 py-10 text-center max-lg:[--scroll-trail-gutter:left] mobile-xl:gap-12 mobile-xl:py-12 md:py-16 lg:gap-16 lg:py-20 lg:text-left"
      >
        {failed && <p role="alert" className="site-content text-center">New articles cannot be loaded right now. Please try again shortly.</p>}
        <PostCards posts={[...articles, ...summaries]} />
      </div>
    </div>
  )
}
