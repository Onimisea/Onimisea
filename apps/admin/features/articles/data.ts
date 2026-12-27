import { DatabaseError, expect, type BlogClient } from "@workspace/blog/client"
import type { Database, Json } from "@workspace/blog/database.types"

export type ArticleRow = Database["public"]["Tables"]["articles"]["Row"]
export type Revision = Database["public"]["Tables"]["article_revisions"]["Row"]
export type ArticleStatus = "draft" | "published" | "unpublished" | "archived"

export interface ArticleSummary {
  id: string
  title: string
  status: ArticleStatus
  slug: string | null
  publishAt: string | null
  updatedAt: string
  category: string | null
}

export interface ArticleFilters {
  search?: string
  status?: ArticleStatus
  categoryId?: string
  sort?: "updated" | "title" | "published"
  page?: number
}

export const PAGE_SIZE = 20

// Titles and categories live on the working revision.
const SUMMARY = `id, status, slug, publish_at, updated_at,
  revision:article_revisions!articles_working_revision_id_fkey!inner(
    title, category_id, categories(name))`

interface SummaryRow {
  id: string
  status: string
  slug: string | null
  publish_at: string | null
  updated_at: string
  revision: { title: string; categories: { name: string } | null }
}

const toSummary = (row: SummaryRow): ArticleSummary => ({
  id: row.id,
  title: row.revision.title || "Untitled",
  status: row.status as ArticleStatus,
  slug: row.slug,
  publishAt: row.publish_at,
  updatedAt: row.updated_at,
  category: row.revision.categories?.name ?? null,
})

export async function listArticles(db: BlogClient, filters: ArticleFilters) {
  let query = db.from("articles").select(SUMMARY, { count: "exact" })
  if (filters.status) query = query.eq("status", filters.status)
  if (filters.categoryId) query = query.eq("revision.category_id", filters.categoryId)
  const search = filters.search?.trim()
  // The typed text is matched as written: % and _ are not wildcards.
  if (search) query = query.ilike("revision.title", `%${search.replace(/[\\%_]/g, "\\$&")}%`)
  query =
    filters.sort === "title"
      ? query.order("revision(title)")
      : filters.sort === "published"
        ? query.order("publish_at", { ascending: false, nullsFirst: false })
        : query.order("updated_at", { ascending: false })
  const from = ((filters.page ?? 1) - 1) * PAGE_SIZE
  const result = await query.order("id").range(from, from + PAGE_SIZE - 1)
  const rows = expect(result) as unknown as SummaryRow[]
  return { rows: rows.map(toSummary), total: result.count ?? 0 }
}

export async function createArticle(db: BlogClient, title: string) {
  return expect(await db.rpc("create_article", { p_title: title }))
}

export async function duplicateArticle(db: BlogClient, id: string) {
  return expect(await db.rpc("duplicate_article", { p_article: id }))
}

export async function loadDraft(db: BlogClient, id: string) {
  const article = expect<ArticleRow | null>(
    await db.from("articles").select("*").eq("id", id).maybeSingle(),
  ) as ArticleRow | null
  if (!article) throw new DatabaseError({ message: "Article not found", code: "PT404" })
  const revision = expect(
    await db.from("article_revisions").select("*").eq("id", article.working_revision_id!).single(),
  )
  const tags = expect(await db.from("revision_tags").select("tag_id").eq("revision_id", revision.id))
  return { article, revision, tagIds: tags.map((tag) => tag.tag_id) }
}

export type Draft = Awaited<ReturnType<typeof loadDraft>>

/** The fields `save_revision` accepts; only those present change. */
export type DraftChanges = Partial<
  Pick<
    Revision,
    | "title" | "slug" | "subtitle" | "excerpt" | "category_id"
    | "featured_media_id" | "featured_poster_id" | "featured_captions_id"
    | "featured_alt" | "featured_transcript" | "social_media_id"
    | "seo_title" | "seo_description" | "related_article_ids"
  >
> & { body?: unknown; tag_ids?: string[] }

export async function saveDraft(db: BlogClient, id: string, version: number, changes: DraftChanges) {
  return expect(
    await db.rpc("save_revision", { p_article: id, p_expected_version: version, p_changes: changes as Json }),
  )
}

export async function listRevisions(db: BlogClient, id: string) {
  return expect(
    await db
      .from("article_revisions")
      .select("id, number, title, updated_at, published_at")
      .eq("article_id", id)
      .order("number", { ascending: false }),
  )
}

export async function restoreRevision(db: BlogClient, id: string, revisionId: string, version: number) {
  return expect(
    await db.rpc("restore_revision", { p_article: id, p_revision: revisionId, p_expected_version: version }),
  )
}

export async function unarchiveArticle(db: BlogClient, id: string, version: number) {
  return expect(await db.rpc("unarchive_article", { p_article: id, p_expected_version: version }))
}

export async function dashboard(db: BlogClient) {
  const [drafts, published, activity] = await Promise.all([
    listArticles(db, { status: "draft" }),
    listArticles(db, { status: "published", sort: "published" }),
    db.from("audit_events").select("id, event, object_type, object_id, created_at").order("id", { ascending: false }).limit(8),
  ])
  return { drafts: drafts.rows.slice(0, 5), published: published.rows.slice(0, 5), activity: expect(activity) }
}
