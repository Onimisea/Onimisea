import assert from "node:assert/strict"
import { test } from "node:test"

import { copyPosts, type CopySource, type CopyTarget } from "../src/copy.ts"

const post = (slug: string, publishedAt: string) => ({
  article: {
    slug, title: slug, subtitle: null, excerpt: "About", publishedAt, categoryId: null,
    body: { type: "doc" as const, content: [
      { type: "image", attrs: { id: "b1", mediaId: "old-image", alt: "A" } },
      { type: "video", attrs: { id: "b2", mediaId: "old-video", posterId: "old-image", transcript: "T" } },
    ] },
    featured: { mediaId: "old-image", posterId: null, captionsId: null, alt: "A", transcript: null },
    socialMediaId: null, seoTitle: "SEO", seoDescription: null,
  },
  media: new Map(["old-image", "old-video"].map((id) => [id, { id, object_key: `${id}.bin`, mime_type: "image/png", width: 1, height: 1, duration_seconds: null }])),
  tags: [] as unknown[],
})

function fakes(existing: Record<string, { id: string; version: number; live: boolean }> = {}) {
  const log: string[] = []
  const saved: Record<string, unknown>[] = []
  const source: CopySource = {
    posts: async () => [post("newer", "2026-02-01"), post("older", "2026-01-01")],
    download: async (key) => new TextEncoder().encode(key),
  }
  const target: CopyTarget = {
    find: async (slug) => existing[slug] ?? null,
    upload: async (file) => { log.push(`upload ${file.id}`); return `new-${file.id}` },
    create: async (title, changes) => { log.push(`create ${title}`); saved.push(changes); return { id: title, version: 2 } },
    publish: async (id, version) => { log.push(`publish ${id} v${version}`) },
  }
  return { source, target, log, saved }
}

test("copies posts oldest first, pointing them at the uploaded files", async () => {
  const { source, target, log, saved } = fakes()
  assert.deepEqual(await copyPosts(source, target), [{ slug: "older", result: "published" }, { slug: "newer", result: "published" }])
  assert.deepEqual(log.slice(0, 4), ["upload old-image", "upload old-video", "create older", "publish older v2"])
  const changes = saved[0] as { featured_media_id: string; body: { content: { attrs: Record<string, string> }[] }; slug: string; seo_title: string }
  assert.equal(changes.slug, "older")
  assert.equal(changes.seo_title, "SEO")
  assert.equal(changes.featured_media_id, "new-old-image")
  assert.deepEqual(changes.body.content.map((node) => [node.attrs.mediaId, node.attrs.posterId]), [["new-old-image", undefined], ["new-old-video", "new-old-image"]])
})

test("is safe to run again: live posts are left alone and half-copied ones finished", async () => {
  const { source, target, log } = fakes({ older: { id: "a", version: 3, live: true }, newer: { id: "b", version: 2, live: false } })
  assert.deepEqual(await copyPosts(source, target), [{ slug: "older", result: "already live" }, { slug: "newer", result: "published" }])
  assert.deepEqual(log, ["publish b v2"])
})
