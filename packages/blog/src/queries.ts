// What visitors read. Every function throws when the database cannot be read,
// so an outage is never mistaken for a missing article.

import { expect, type BlogClient } from "./client.ts"
import type { ContentDocument } from "./content.ts"
import type { Database } from "./database.types.ts"
import { isSlug } from "./slug.ts"
import { mediaIds } from "./content.ts"

type Tables = Database["public"]["Tables"]
type ViewRow = Database["public"]["Views"]["public_articles"]["Row"]

export interface Article {
  id: string
  revisionId: string
  slug: string
  title: string
  subtitle: string | null
  excerpt: string
  body: ContentDocument
  authorId: string
  categoryId: string | null
  featured: {
    mediaId: string | null
    posterId: string | null
    captionsId: string | null
    alt: string | null
    transcript: string | null
  }
  socialMediaId: string | null
  seoTitle: string | null
  seoDescription: string | null
  readingMinutes: number
  publishedAt: string
  updatedAt: string | null
}

export type PublicMedia = Pick<
  Tables["media_assets"]["Row"],
  | "id"
  | "object_key"
  | "kind"
  | "mime_type"
  | "width"
  | "height"
  | "duration_seconds"
>
export type Author = Pick<
  Tables["authors"]["Row"],
  "id" | "name" | "slug" | "bio" | "links" | "avatar_media_id"
>
export type Term = Pick<Tables["categories"]["Row"], "id" | "name" | "slug">

export type ArticleResult =
  | {
      status: "found"
      article: Article
      author: Author
      category: Term | null
      tags: Term[]
      /** By asset id. */
      media: Map<string, PublicMedia>
    }
  | { status: "redirect"; slug: string }
  | { status: "missing" }

const PER_PAGE = 10
const MEDIA_COLUMNS =
  "id, object_key, kind, mime_type, width, height, duration_seconds"

/** The address of a published file on the public media domain. */
export function publicMediaUrl(base: string, key: string) {
  return `${base.replace(/\/+$/, "")}/${key}`
}

// View columns are typed nullable; the view's joins guarantee the required ones.
function toArticle(row: ViewRow): Article {
  return {
    id: row.id!,
    revisionId: row.revision_id!,
    slug: row.slug!,
    title: row.title!,
    subtitle: row.subtitle,
    excerpt: row.excerpt!,
    body: row.body as unknown as ContentDocument,
    authorId: row.author_id!,
    categoryId: row.category_id,
    featured: {
      mediaId: row.featured_media_id,
      posterId: row.featured_poster_id,
      captionsId: row.featured_captions_id,
      alt: row.featured_alt,
      transcript: row.featured_transcript,
    },
    socialMediaId: row.social_media_id,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    readingMinutes: row.reading_minutes!,
    publishedAt: row.published_at!,
    updatedAt: row.updated_at,
  }
}

export async function listArticles(
  client: BlogClient,
  options: {
    query?: string
    category?: string
    tag?: string
    page?: number
    perPage?: number
  } = {}
) {
  const perPage = Math.min(
    Math.max(Math.trunc(options.perPage ?? PER_PAGE), 1),
    50
  )
  const page = Math.min(Math.max(Math.trunc(options.page ?? 1) || 1, 1), 10_000)
  const rows = expect(
    await client.rpc("search_articles", {
      p_query: options.query,
      p_category: options.category,
      p_tag: options.tag,
      p_limit: perPage,
      p_offset: (page - 1) * perPage,
    })
  )
  return {
    total: Number(rows[0]?.total_count ?? 0),
    articles: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      excerpt: row.excerpt,
      authorId: row.author_id,
      categoryId: row.category_id,
      featuredMediaId: row.featured_media_id,
      featuredPosterId: row.featured_poster_id,
      featuredAlt: row.featured_alt,
      readingMinutes: row.reading_minutes,
      publishedAt: row.published_at,
      updatedAt: row.updated_at,
    })),
  }
}

export async function getMedia(client: BlogClient, ids: (string | null)[]) {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))]
  if (wanted.length === 0) return new Map<string, PublicMedia>()
  const rows = expect(
    await client.from("media_assets").select(MEDIA_COLUMNS).in("id", wanted)
  )
  return new Map(rows.map((row) => [row.id, row]))
}

export async function getArticle(
  client: BlogClient,
  slug: string
): Promise<ArticleResult> {
  if (!isSlug(slug)) return { status: "missing" }
  const row = expect<ViewRow | null>(
    await client
      .from("public_articles")
      .select("*")
      .eq("slug", slug)
      .maybeSingle()
  ) as ViewRow | null
  if (!row) {
    const moved = expect(await client.rpc("resolve_slug", { p_slug: slug }))
    return moved[0]
      ? { status: "redirect", slug: moved[0].slug }
      : { status: "missing" }
  }

  const article = toArticle(row)
  const [author, category, tagRows] = await Promise.all([
    client
      .from("authors")
      .select("id, name, slug, bio, links, avatar_media_id")
      .eq("id", article.authorId)
      .single(),
    article.categoryId
      ? client
          .from("categories")
          .select("id, name, slug")
          .eq("id", article.categoryId)
          .maybeSingle()
      : { data: null, error: null },
    client
      .from("revision_tags")
      .select("tags (id, name, slug)")
      .eq("revision_id", article.revisionId),
  ])
  const writer = expect(author)
  const media = await getMedia(client, [
    ...mediaIds(article.body),
    article.featured.mediaId,
    article.featured.posterId,
    article.featured.captionsId,
    article.socialMediaId,
    writer.avatar_media_id,
  ])
  if (category.error) expect(category)
  return {
    status: "found",
    article,
    author: writer,
    category: category.data,
    tags: expect(tagRows).flatMap((item) => item.tags ?? []),
    media,
  }
}

export async function featuredArticle(
  client: BlogClient
): Promise<Article | null> {
  const id = expect<string | null>(await client.rpc("featured_article_id")) as
    string | null
  if (!id) return null
  const row = expect(
    await client.from("public_articles").select("*").eq("id", id).maybeSingle()
  )
  return row ? toArticle(row) : null
}

export async function relatedArticles(
  client: BlogClient,
  articleId: string,
  limit = 3
) {
  const rows = expect(
    await client.rpc("related_articles", {
      p_article: articleId,
      p_limit: limit,
    })
  )
  return rows.map(toArticle)
}

export async function sitemapArticles(client: BlogClient) {
  const entries: { slug: string; lastModified: string }[] = []
  // The API returns at most 1000 rows a request.
  for (let from = 0; ; from += 1000) {
    const rows = expect(
      await client
        .from("public_articles")
        .select("slug, published_at, updated_at")
        .order("published_at", { ascending: false })
        .range(from, from + 999)
    )
    entries.push(
      ...rows.map((row) => ({
        slug: row.slug!,
        lastModified: row.updated_at ?? row.published_at!,
      }))
    )
    if (rows.length < 1000) return entries
  }
}

/** Categories and tags in use by live articles, for filters. */
export async function taxonomy(client: BlogClient) {
  const [categories, tags] = await Promise.all([
    client.from("categories").select("id, name, slug").order("name"),
    client.from("tags").select("id, name, slug").order("name"),
  ])
  return { categories: expect(categories), tags: expect(tags) }
}
