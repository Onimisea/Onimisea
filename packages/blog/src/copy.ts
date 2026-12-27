// Copies published posts, with their files, from one blog to another.

import type { ContentDocument, ContentNode } from "./content.ts"
import type { Article, PublicMedia } from "./queries.ts"

export type CopyMedia = Omit<PublicMedia, "kind">

export interface CopySource {
  posts(): Promise<
    {
      article: Pick<Article, "slug" | "title" | "subtitle" | "excerpt" | "body" | "featured" | "socialMediaId" | "seoTitle" | "seoDescription" | "publishedAt" | "categoryId">
      media: Map<string, CopyMedia>
      tags: unknown[]
    }[]
  >
  download(objectKey: string): Promise<Uint8Array>
}

export interface CopyTarget {
  find(slug: string): Promise<{ id: string; version: number; live: boolean } | null>
  /** Returns the new file's id. */
  upload(file: CopyMedia, bytes: Uint8Array): Promise<string>
  create(title: string, changes: Record<string, unknown>): Promise<{ id: string; version: number }>
  publish(id: string, version: number): Promise<void>
}

export async function copyPosts(source: CopySource, target: CopyTarget) {
  const results: { slug: string; result: "published" | "already live" }[] = []
  // Oldest first, so the newest is still listed first afterwards.
  const posts = (await source.posts()).sort((a, b) => a.article.publishedAt.localeCompare(b.article.publishedAt))
  const uploaded = new Map<string, string>()

  for (const { article, media } of posts) {
    const found = await target.find(article.slug)
    if (found?.live) {
      results.push({ slug: article.slug, result: "already live" })
      continue
    }
    if (found) {
      await target.publish(found.id, found.version)
      results.push({ slug: article.slug, result: "published" })
      continue
    }

    const copy = async (id: unknown) => {
      if (typeof id !== "string") return null
      if (!uploaded.has(id)) {
        const file = media.get(id)
        if (!file) throw new Error(`A file used by ${article.slug} is missing`)
        uploaded.set(id, await target.upload(file, await source.download(file.object_key)))
      }
      return uploaded.get(id)!
    }
    const move = async (node: ContentNode): Promise<ContentNode> => {
      const attrs = node.attrs && { ...node.attrs }
      for (const key of ["mediaId", "posterId", "captionsId"]) {
        if (attrs && typeof attrs[key] === "string") attrs[key] = await copy(attrs[key])
      }
      const content: ContentNode[] = []
      for (const child of node.content ?? []) content.push(await move(child))
      return { ...node, ...(attrs && { attrs }), ...(node.content && { content }) }
    }
    const blocks: ContentNode[] = []
    for (const node of article.body.content) blocks.push(await move(node))
    const body: ContentDocument = { type: "doc", content: blocks }

    const created = await target.create(article.title, {
      slug: article.slug,
      subtitle: article.subtitle,
      excerpt: article.excerpt,
      body,
      featured_media_id: await copy(article.featured.mediaId),
      featured_poster_id: await copy(article.featured.posterId),
      featured_captions_id: await copy(article.featured.captionsId),
      featured_alt: article.featured.alt,
      featured_transcript: article.featured.transcript,
      social_media_id: await copy(article.socialMediaId),
      seo_title: article.seoTitle,
      seo_description: article.seoDescription,
    })
    await target.publish(created.id, created.version)
    results.push({ slug: article.slug, result: "published" })
  }
  return results
}
