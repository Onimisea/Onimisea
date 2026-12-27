// The website's side of the blog. Needs no running server.
/* global process */
/* eslint-disable turbo/no-undeclared-env-vars */
import assert from "node:assert/strict"
import { test } from "node:test"

import { articleMedia, blogSource, formatDate, isBanner, postStructuredData, shareImage } from "../lib/blog.ts"

test("the blog stays static until every setting is present", () => {
  delete process.env.SUPABASE_URL
  assert.equal(blogSource(), null)
  Object.assign(process.env, { SUPABASE_URL: "http://127.0.0.1:1", SUPABASE_ANON_KEY: "k" })
  assert.equal(blogSource(), null)
  process.env.MEDIA_URL = "https://media.example.test/"
  assert.equal(blogSource().mediaBase, "https://media.example.test/")
})

test("media gets its public address", () => {
  const map = new Map([["m1", { id: "m1", object_key: "a.png", kind: "image", width: 4, height: 3 }]])
  assert.deepEqual(articleMedia(map, "https://media.example.test/"), {
    m1: { url: "https://media.example.test/a.png", kind: "image", width: 4, height: 3 },
  })
})

test("dates read the same wherever the server is", () => {
  assert.equal(formatDate("2026-12-27T23:30:00Z"), "28 December 2026")
})

test("only a landscape picture spans the page", () => {
  assert.equal(isBanner({ kind: "image", width: 2100, height: 900 }), true)
  assert.equal(isBanner({ kind: "image", width: 900, height: 1125 }), false)
  assert.equal(isBanner({ kind: "image", width: 900, height: 900 }), false)
  assert.equal(isBanner({ kind: "video", width: 1280, height: 720 }), false)
  assert.equal(isBanner({ kind: "image", width: null, height: null }), false)
  assert.equal(isBanner(undefined), false)
})

test("a shared post shows its own picture, or a video's poster", () => {
  const media = {
    p: { url: "https://m.test/p.webp", kind: "image", width: 2100, height: 900 },
    v: { url: "https://m.test/v.mp4", kind: "video", width: 1280, height: 720 },
  }
  assert.deepEqual(shareImage(media, { mediaId: "p", alt: "Points" }), { url: "https://m.test/p.webp", width: 2100, height: 900, alt: "Points" })
  assert.equal(shareImage(media, { mediaId: "v", posterId: "p" }).url, "https://m.test/p.webp")
  assert.equal(shareImage(media, { mediaId: "v" }), undefined)
  assert.equal(shareImage(media, { mediaId: null }), undefined)
  assert.equal(shareImage(media, { mediaId: "gone" }), undefined)
})

test("a post describes itself to machines with what readers can see", () => {
  const data = postStructuredData({
    article: { slug: "a-post", title: "A post", excerpt: "About", publishedAt: "2026-01-01T00:00:00Z", updatedAt: null },
    publisher: { name: "Onimisea" },
    image: { url: "https://m.test/p.webp" },
  })
  const [posting, crumbs] = data["@graph"]
  assert.equal(posting["@type"], "BlogPosting")
  assert.equal(posting.headline, "A post")
  assert.equal(posting.url, "https://onimisea.com/blog/a-post")
  assert.equal(posting.author.name, "Onimisea")
  assert.deepEqual([posting.datePublished, posting.dateModified], ["2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"])
  assert.deepEqual(posting.image, ["https://m.test/p.webp"])
  assert.deepEqual(crumbs.itemListElement.map((crumb) => [crumb.position, crumb.name, crumb.item]), [
    [1, "Home", "https://onimisea.com/"],
    [2, "Blog", "https://onimisea.com/blog"],
    [3, "A post", "https://onimisea.com/blog/a-post"],
  ])
})
