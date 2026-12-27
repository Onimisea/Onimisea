import { expect, type BlogClient } from "@workspace/blog/client"
import type { Database } from "@workspace/blog/database.types"
import type { MediaKind } from "@workspace/blog/media"

export type MediaAsset = Database["public"]["Tables"]["media_assets"]["Row"]

export const MEDIA_PAGE_SIZE = 24

export async function listMedia(db: BlogClient, filters: { kind?: MediaKind; search?: string; page?: number }) {
  let query = db.from("media_assets").select("*", { count: "exact" }).eq("status", "ready")
  if (filters.kind) query = query.eq("kind", filters.kind)
  const search = filters.search?.trim()
  if (search) query = query.ilike("original_name", `%${search.replace(/[\\%_]/g, "\\$&")}%`)
  const from = ((filters.page ?? 1) - 1) * MEDIA_PAGE_SIZE
  const result = await query.order("created_at", { ascending: false }).order("id").range(from, from + MEDIA_PAGE_SIZE - 1)
  return { rows: expect(result), total: result.count ?? 0 }
}

export async function getMedia(db: BlogClient, ids: string[]) {
  if (ids.length === 0) return new Map<string, MediaAsset>()
  const rows = expect(await db.from("media_assets").select("*").in("id", ids))
  return new Map(rows.map((row) => [row.id, row]))
}
