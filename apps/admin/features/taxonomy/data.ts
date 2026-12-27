import { expect, type BlogClient } from "@workspace/blog/client"
import { slugify } from "@workspace/blog/slug"

export type TermKind = "categories" | "tags"

export interface Term {
  id: string
  name: string
  slug: string
  active: boolean
  /** Saved versions of articles that use it. */
  uses: number
}

export async function listTerms(db: BlogClient, kind: TermKind): Promise<Term[]> {
  const uses = kind === "categories" ? "article_revisions(count)" : "revision_tags(count)"
  const rows = expect(await db.from(kind).select(`id, name, slug, active, ${uses}`).order("name")) as unknown as (Omit<Term, "uses"> & Record<string, { count: number }[]>)[]
  return rows.map(({ id, name, slug, active, ...rest }) => ({
    id,
    name,
    slug,
    active,
    uses: Object.values(rest)[0]?.[0]?.count ?? 0,
  }))
}

/** A rename keeps the address, so existing links go on working. */
export async function saveTerm(db: BlogClient, kind: TermKind, term: { id?: string; name: string; active?: boolean }) {
  const name = term.name.trim()
  const result = term.id
    ? await db.from(kind).update({ name, active: term.active }).eq("id", term.id).select("id, name, slug").single()
    : await db.from(kind).insert({ name, slug: slugify(name) }).select("id, name, slug").single()
  if (result.error?.code === "23505") throw new Error("That name already exists")
  return expect(result)
}

export async function mergeTerm(db: BlogClient, kind: TermKind, from: string, into: string) {
  const merge = kind === "categories" ? "merge_category" : "merge_tag"
  expect(await db.rpc(merge, { p_from: from, p_into: into }))
}

export async function deleteTerm(db: BlogClient, kind: TermKind, id: string) {
  expect(await db.from(kind).delete().eq("id", id))
}
