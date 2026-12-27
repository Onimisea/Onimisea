// @vitest-environment node
// The screens' data access against the local Supabase stack (npm run test:local).
import { createPublicClient, createUserClient, expect as unwrap, type BlogClient } from "@workspace/blog/client"
import { createOwner } from "@workspace/blog/owner"
import { beforeAll, describe, expect, it } from "vitest"

import * as articles from "../../features/articles/data.ts"
import * as media from "../../features/media/data.ts"
import * as settings from "../../features/settings/data.ts"
import * as terms from "../../features/taxonomy/data.ts"

const env = process.env
const run = crypto.randomUUID().slice(0, 8)

describe.skipIf(!env.API_URL)("admin data access", () => {
  let db: BlogClient
  let article = ""

  beforeAll(async () => {
    const email = `data-${run}@example.test`
    const password = "Local-test-password-1"
    await createOwner({ url: env.API_URL!, serviceKey: env.SERVICE_ROLE_KEY!, email, password })
    const { data } = await createPublicClient(env.API_URL!, env.ANON_KEY!).auth.signInWithPassword({ email, password })
    db = createUserClient(env.API_URL!, env.ANON_KEY!, data.session!.access_token)
  })

  it("creates, edits, finds and duplicates articles", async () => {
    article = await articles.createArticle(db, `Zebra ${run}`)
    const category = await terms.saveTerm(db, "categories", { name: `Field ${run}` })
    const tag = await terms.saveTerm(db, "tags", { name: `Notes ${run}` })
    let draft = await articles.loadDraft(db, article)
    expect(draft.revision.title).toBe(`Zebra ${run}`)
    expect(draft.tagIds).toEqual([])
    const version = await articles.saveDraft(db, article, draft.article.lock_version, { category_id: category.id, tag_ids: [tag.id], slug: `zebra-${run}` })
    draft = await articles.loadDraft(db, article)
    expect([draft.article.lock_version, draft.tagIds]).toEqual([version, [tag.id]])
    await expect(articles.saveDraft(db, article, 1, { title: "stale" })).rejects.toMatchObject({ code: "PT409" })

    const found = await articles.listArticles(db, { search: `zebra ${run}` })
    expect(found.total).toBe(1)
    expect(found.rows[0]).toMatchObject({ id: article, title: `Zebra ${run}`, status: "draft", category: `Field ${run}` })
    expect((await articles.listArticles(db, { categoryId: category.id, status: "draft", sort: "title" })).total).toBe(1)
    expect((await articles.listArticles(db, { status: "published", search: run })).total).toBe(0)
    expect((await articles.listArticles(db, { search: `%${run}_` })).total).toBe(0)

    const copy = await articles.duplicateArticle(db, article)
    expect((await articles.listArticles(db, { search: run, sort: "updated" })).rows.map((row) => row.id)).toContain(copy)
  })

  it("keeps history that can be restored", async () => {
    const { article: before } = await articles.loadDraft(db, article)
    const history = await articles.listRevisions(db, article)
    expect(history.length).toBeGreaterThan(0)
    const version = await articles.restoreRevision(db, article, history.at(-1)!.id, before.lock_version)
    expect(version).toBe(before.lock_version + 1)
  })

  it("summarises recent work", async () => {
    const summary = await articles.dashboard(db)
    expect(summary.drafts.length).toBeGreaterThan(0)
    expect(summary.activity[0]!.event).toBeTruthy()
  })

  it("renames, merges, archives and deletes topics, with usage counts", async () => {
    const first = await terms.saveTerm(db, "tags", { name: `Old ${run}` })
    const second = await terms.saveTerm(db, "tags", { name: `New ${run}` })
    expect(first.slug).toBe(`old-${run}`)
    await terms.saveTerm(db, "tags", { id: first.id, name: `Older ${run}`, active: false })
    const list = await terms.listTerms(db, "tags")
    expect(list.find((item) => item.id === first.id)).toMatchObject({ name: `Older ${run}`, slug: `old-${run}`, active: false, uses: 0 })
    await terms.mergeTerm(db, "tags", first.id, second.id)
    await terms.deleteTerm(db, "tags", second.id)
    expect((await terms.listTerms(db, "tags")).some((item) => item.id === second.id)).toBe(false)
    const category = await terms.saveTerm(db, "categories", { name: `Gone ${run}` })
    const into = await terms.saveTerm(db, "categories", { name: `Kept ${run}` })
    await terms.mergeTerm(db, "categories", category.id, into.id)
    expect((await terms.listTerms(db, "categories")).some((item) => item.id === category.id)).toBe(false)
  })

  it("says plainly when a name is already taken", async () => {
    await terms.saveTerm(db, "tags", { name: `Twin ${run}` })
    await expect(terms.saveTerm(db, "tags", { name: `Twin ${run}` })).rejects.toThrow(/already exists/)
  })

  it("lists media and keeps site settings", async () => {
    unwrap(await db.from("media_assets").insert({ object_key: `${crypto.randomUUID()}.png`, kind: "image", mime_type: "image/png", byte_size: 5, status: "ready", original_name: `shot-${run}.png` }))
    const page = await media.listMedia(db, { kind: "image", search: `shot-${run}` })
    expect(page.total).toBe(1)
    expect((await media.getMedia(db, [page.rows[0]!.id])).get(page.rows[0]!.id)?.kind).toBe("image")
    expect((await media.getMedia(db, [])).size).toBe(0)
    const before = await settings.loadSettings(db)
    expect(before).toMatchObject({ publisher_name: "Onimisea", publisher_avatar_media_id: null })
    await settings.saveSettings(db, { ...before, featured_article_id: article })
    expect((await settings.loadSettings(db)).featured_article_id).toBe(article)
    expect((await settings.publishedChoices(db))).toBeInstanceOf(Array)
  })
})
