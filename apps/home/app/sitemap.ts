import { siteUrl } from "@/lib/site"
import type { MetadataRoute } from "next"

const paths = [
  "",
  "/services/managed-ai-website",
  "/work",
  "/blog",
  "/privacy",
  "/terms",
]

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((path) => ({ url: `${siteUrl}${path}` }))
}
