import { sitemapArticles } from "@workspace/blog/queries"
import type { MetadataRoute } from "next"
import { connection } from "next/server"

import { blogSource } from "@/lib/blog"
import { siteUrl } from "@/lib/site"

const paths = [
  "",
  "/services/managed-ai-website",
  "/work",
  "/blog",
  "/privacy",
  "/terms",
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Read on each request, so a new post is listed without a deployment.
  await connection()
  const source = blogSource()
  const posts = source ? await sitemapArticles(source.client) : []
  return [
    ...paths.map((path) => ({ url: `${siteUrl}${path}` })),
    ...posts.map((post) => ({ url: `${siteUrl}/blog/${post.slug}`, lastModified: post.lastModified })),
  ]
}
