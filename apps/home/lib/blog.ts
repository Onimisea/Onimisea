// What the website needs to show published articles.

import { createPublicClient } from "@workspace/blog/client"
import { publicMediaUrl, type PublicMedia } from "@workspace/blog/queries"
import type { MediaKind } from "@workspace/blog/media"

import { siteUrl } from "./site.ts"

/** Null until the database and media address are set; the blog stays static. */
export function blogSource() {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: key, MEDIA_URL: mediaBase } = process.env
  return url && key && mediaBase ? { client: createPublicClient(url, key), mediaBase } : null
}

export function articleMedia(media: Map<string, PublicMedia>, base: string) {
  return Object.fromEntries(
    [...media].map(([id, file]) => [
      id,
      { url: publicMediaUrl(base, file.object_key), kind: file.kind as MediaKind, width: file.width, height: file.height },
    ]),
  )
}

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Lagos" }).format(new Date(value))

/** A landscape picture can span the page without growing taller than the screen. */
export const isBanner = (file?: { kind: string; width: number | null; height: number | null }) =>
  file?.kind === "image" && Number(file.width) > Number(file.height)

/** The picture a network shows for a shared post: its own, or its video's poster. */
export function shareImage(
  media: ReturnType<typeof articleMedia>,
  featured: { mediaId: string | null; posterId?: string | null; alt?: string | null },
) {
  const picture = [featured.mediaId, featured.posterId]
    .map((id) => (id ? media[id] : undefined))
    .find((file) => file?.kind === "image")
  if (!picture) return undefined
  const { url, width, height } = picture
  return { url, width: width ?? undefined, height: height ?? undefined, alt: featured.alt ?? "" }
}

/** The post and its breadcrumbs, as search engines and agents read them. */
export function postStructuredData({
  article,
  publisher,
  image,
}: {
  article: { slug: string; title: string; excerpt: string; publishedAt: string; updatedAt: string | null }
  publisher: { name: string }
  image?: { url: string }
}) {
  const url = `${siteUrl}/blog/${article.slug}`
  const organization = `${siteUrl}/#organization`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: article.title,
        description: article.excerpt,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt ?? article.publishedAt,
        ...(image && { image: [image.url] }),
        author: { "@type": "Organization", "@id": organization, name: publisher.name },
        publisher: { "@id": organization },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { name: "Home", item: `${siteUrl}/` },
          { name: "Blog", item: `${siteUrl}/blog` },
          { name: article.title, item: url },
        ].map((crumb, index) => ({ "@type": "ListItem", position: index + 1, ...crumb })),
      },
    ],
  }
}
