import { expect, type BlogClient } from "@workspace/blog/client"

export interface Settings {
  featured_article_id: string | null
  default_social_media_id: string | null
  publisher_name: string
  publisher_avatar_media_id: string | null
}

export async function loadSettings(db: BlogClient): Promise<Settings> {
  return expect(await db.from("blog_settings").select("featured_article_id, default_social_media_id, publisher_name, publisher_avatar_media_id").single())
}

export async function saveSettings(db: BlogClient, settings: Settings) {
  expect(await db.from("blog_settings").update(settings).eq("id", true))
}

/** Articles that can be featured. */
export async function publishedChoices(db: BlogClient) {
  const rows = expect(await db.from("public_articles").select("id, title").order("published_at", { ascending: false }).limit(200))
  return rows.map((row) => ({ id: row.id!, title: row.title! }))
}
