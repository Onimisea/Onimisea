import { getArticle } from "@workspace/blog/queries"
import { ArticleContent, featuredDocument } from "@workspace/ui/components/article-content"
import { ShareLinks } from "@workspace/ui/components/share-links"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound, permanentRedirect } from "next/navigation"
import { connection } from "next/server"
import { cache } from "react"

import { ArticleBreadcrumb } from "@/components/article-breadcrumb"
import { JsonLd } from "@/components/json-ld"
import { articleMedia, blogSource, formatDate, isBanner, postStructuredData, shareImage } from "@/lib/blog"
import { pageMetadata } from "@/lib/page-metadata"
import { siteUrl } from "@/lib/site"

type Props = { params: Promise<{ slug: string }> }

const load = cache(async (slug: string) => {
  const source = blogSource()
  if (!source) return null
  return { source, result: await getArticle(source.client, slug) }
})

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection()
  const { slug } = await params
  const found = await load(slug)
  if (found?.result.status !== "found") return {}
  const { article } = found.result
  const media = articleMedia(found.result.media, found.source.mediaBase)
  return pageMetadata({
    path: `/blog/${article.slug}`,
    title: `${article.seoTitle || article.title} | Onimisea`,
    description: article.seoDescription || article.excerpt || article.title,
    image: shareImage(media, article.featured),
  })
}

export default async function ArticlePage({ params }: Props) {
  await connection()
  const { slug } = await params
  const found = await load(slug)
  if (!found || found.result.status === "missing") notFound()
  if (found.result.status === "redirect") permanentRedirect(`/blog/${found.result.slug}`)

  const { article, publisher, category, tags } = found.result
  const media = articleMedia(found.result.media, found.source.mediaBase)
  const lead = featuredDocument(media, article.featured)
  const banner = isBanner(article.featured.mediaId ? media[article.featured.mediaId] : undefined)
  const avatar = publisher.avatarMediaId ? media[publisher.avatarMediaId] : undefined

  return (
    <article className="site-content grid max-w-3xl grid-cols-[minmax(0,1fr)] content-start gap-6 py-10 md:py-16">
      <JsonLd data={postStructuredData({ article, publisher, image: shareImage(media, article.featured) })} />
      <header className="grid gap-4 max-md:pl-4">
        <ArticleBreadcrumb title={article.title} />
        {category && <p className="text-sm font-bold text-muted-foreground">{category.name}</p>}
        <h1 className="site-hero-heading [--site-hero-desktop-size:3rem]">{article.title}</h1>
        {(article.subtitle || article.excerpt) && <p className="site-lead-copy text-muted-foreground">{article.subtitle || article.excerpt}</p>}
        <div className="flex items-center gap-3">
          {avatar && (
            <Image src={avatar.url} alt="" width={48} height={48} unoptimized className="size-12 rounded-full object-cover object-[50%_30%]" />
          )}
          <p className="site-supporting-copy">
            <span className="block font-semibold">{publisher.name}</span>
            <span className="text-muted-foreground">
              <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time> · {article.readingMinutes} min read
              {article.updatedAt && <> · Updated <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time></>}
            </span>
          </p>
        </div>
      </header>
      {lead && (
        <ArticleContent
          document={lead}
          media={media}
          className={
            banner
              ? // The body is the size container, so 100cqw is the page without its scrollbar.
                "relative left-1/2 w-[100cqw] -translate-x-1/2 [&_img]:rounded-none"
              : "max-md:pl-4 [&_img]:mx-auto [&_img]:max-h-[70svh] [&_img]:w-auto [&_img]:max-w-full"
          }
        />
      )}
      {/* Phones leave room for the share icons at the left edge. */}
      <ArticleContent document={article.body} media={media} className="max-md:pl-4" />
      {tags.length > 0 && (
        <ul aria-label="Tags" className="flex flex-wrap gap-2 max-md:pl-4">
          {tags.map((tag) => <li key={tag.id} className="rounded-full border px-3 py-1 text-sm">{tag.name}</li>)}
        </ul>
      )}
      <ShareLinks url={`${siteUrl}/blog/${article.slug}`} title={article.title} />
    </article>
  )
}
