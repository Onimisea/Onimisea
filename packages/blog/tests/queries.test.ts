import assert from "node:assert/strict"
import { before, describe, test } from "node:test"

import { createPublicClient, expect } from "../src/client.ts"
import {
  featuredArticle,
  getArticle,
  listArticles,
  relatedArticles,
  sitemapArticles,
  taxonomy,
} from "../src/queries.ts"
import {
  body,
  local,
  newOwner,
  password,
  skip,
  unique,
} from "./support/local.ts"

describe("public queries", { skip }, () => {
  const run = unique()
  const word = `okapi${run}`
  let first = ""
  let second = ""
  let reader: ReturnType<typeof createPublicClient>

  before(async () => {
    const { client } = await newOwner()
    reader = createPublicClient(local.url, local.anonKey)
    const author = expect(
      await client
        .from("authors")
        .insert({ name: "Ada", slug: `ada-${run}` })
        .select()
        .single()
    )
    const category = expect(
      await client
        .from("categories")
        .insert({ name: "Field", slug: `field-${run}` })
        .select()
        .single()
    )
    const tag = expect(
      await client
        .from("tags")
        .insert({ name: "Notes", slug: `notes-${run}` })
        .select()
        .single()
    )

    const publish = async (title: string, slug: string) => {
      const id = expect(
        await client.rpc("create_article", {
          p_title: title,
          p_author: author.id,
        })
      )
      expect(
        await client.rpc("save_revision", {
          p_article: id,
          p_expected_version: 1,
          p_changes: {
            slug,
            body: body(word),
            category_id: category.id,
            tag_ids: [tag.id],
          },
        })
      )
      expect(
        await client.rpc("publish_article", {
          p_article: id,
          p_expected_version: 2,
        })
      )
      return id
    }
    first = await publish("First", `first-${run}`)
    second = await publish("Second", `second-${run}`)
    // Rename the first, leaving a redirect behind.
    expect(
      await client.rpc("save_revision", {
        p_article: first,
        p_expected_version: 3,
        p_changes: { slug: `renamed-${run}` },
      })
    )
    expect(
      await client.rpc("publish_article", {
        p_article: first,
        p_expected_version: 4,
      })
    )
  })

  test("nobody can register an account", async () => {
    const { data, error } = await reader.auth.signUp({
      email: `visitor-${run}@example.test`,
      password,
    })
    assert.ok(error)
    assert.equal(data.user, null)
  })

  test("lists, searches, filters and pages", async () => {
    const found = await listArticles(reader, { query: word })
    assert.equal(found.total, 2)
    assert.deepEqual(
      found.articles.map((article) => article.title),
      ["Second", "First"]
    )
    const page = await listArticles(reader, {
      category: `field-${run}`,
      tag: `notes-${run}`,
      page: 2,
      perPage: 1,
    })
    assert.equal(page.total, 2)
    assert.deepEqual(
      page.articles.map((article) => article.id),
      [first]
    )
    assert.deepEqual(
      await listArticles(reader, { query: "nothing-matches-this" }),
      { articles: [], total: 0 }
    )
  })

  test("returns an article with what it needs", async () => {
    const result = await getArticle(reader, `second-${run}`)
    assert.equal(result.status, "found")
    if (result.status !== "found") return
    assert.equal(result.article.title, "Second")
    assert.equal(result.author.name, "Ada")
    assert.equal(result.category?.slug, `field-${run}`)
    assert.deepEqual(
      result.tags.map((tag) => tag.slug),
      [`notes-${run}`]
    )
    assert.equal(result.media.size, 0)
  })

  test("distinguishes a moved article from a missing one", async () => {
    assert.deepEqual(await getArticle(reader, `first-${run}`), {
      status: "redirect",
      slug: `renamed-${run}`,
    })
    assert.deepEqual(await getArticle(reader, `never-${run}`), {
      status: "missing",
    })
    assert.deepEqual(await getArticle(reader, "Not A Slug"), {
      status: "missing",
    })
  })

  test("does not report a failed read as a missing article", async () => {
    const offline = createPublicClient("http://127.0.0.1:1", local.anonKey)
    await assert.rejects(getArticle(offline, `second-${run}`))
    await assert.rejects(listArticles(offline))
  })

  test("offers featured, related, sitemap and topic lists", async () => {
    assert.ok((await featuredArticle(reader))?.title)
    assert.deepEqual(
      (await relatedArticles(reader, second)).map((article) => article.id)[0],
      first
    )
    const entry = (await sitemapArticles(reader)).find(
      (item) => item.slug === `renamed-${run}`
    )
    assert.ok(entry?.lastModified)
    const topics = await taxonomy(reader)
    assert.ok(topics.categories.some((item) => item.slug === `field-${run}`))
    assert.ok(topics.tags.some((item) => item.slug === `notes-${run}`))
  })
})
