// Copies the posts published on this computer to the live blog.
//   npm run copy-posts
// Safe to run again: posts that are already live are left alone.
import { readFileSync } from "node:fs"

import { createClient } from "@supabase/supabase-js"

import { createPublicClient, expect } from "../packages/blog/src/client.ts"
import { copyPosts, type CopySource, type CopyTarget } from "../packages/blog/src/copy.ts"
import { getArticle, publicMediaUrl, sitemapArticles } from "../packages/blog/src/queries.ts"
import { ask, done } from "./ask.mts"

function localBlog(): CopySource {
  const env = Object.fromEntries(
    readFileSync(new URL("../apps/home/.env", import.meta.url), "utf8")
      .split("\n")
      .filter((line) => line.includes("="))
      .map((line) => [line.slice(0, line.indexOf("=")), line.slice(line.indexOf("=") + 1)])
  )
  const db = createPublicClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!)
  return {
    async posts() {
      const found = []
      for (const { slug } of await sitemapArticles(db)) {
        const result = await getArticle(db, slug)
        if (result.status !== "found") continue
        if (result.category || result.tags.length)
          console.log(`Note: add the topic and tags of "${result.article.title}" again in the live admin.`)
        found.push(result)
      }
      return found
    },
    async download(key) {
      const response = await fetch(publicMediaUrl(env.MEDIA_URL!, key))
      if (!response.ok) throw new Error(`Could not read a local file (${response.status})`)
      return new Uint8Array(await response.arrayBuffer())
    },
  }
}

async function liveBlog(): Promise<CopyTarget> {
  const admin = (await ask("Live admin address (https://...)")).replace(/\/+$/, "")
  const url = await ask("Live Supabase project URL")
  const key = await ask("Live Supabase public (anon) key")
  const email = await ask("Your admin email")
  const password = await ask("Your admin password (hidden)", true)
  done()

  const db = createClient(url, key, { auth: { persistSession: false } })
  const { session } = expect(await db.auth.signInWithPassword({ email, password }))
  const api = async (path: string, body?: object) => {
    const response = await fetch(`${admin}/api/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${session!.access_token}`, "content-type": "application/json" },
      body: body && JSON.stringify(body),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) throw new Error(data?.error ?? `The admin answered ${response.status}`)
    return data
  }

  return {
    async find(slug) {
      const row = expect(
        await db.from("articles").select("id, status, lock_version").eq("slug", slug).limit(1)
      )[0]
      return row ? { id: row.id, version: row.lock_version, live: row.status === "published" } : null
    },
    async upload(file, bytes) {
      const created = await api("media", {
        type: file.mime_type,
        size: bytes.length,
        name: file.object_key.split("/").pop(),
        width: file.width ?? undefined,
        height: file.height ?? undefined,
        durationSeconds: file.duration_seconds ?? undefined,
      })
      const sent = await fetch(created.uploadUrl, { method: "PUT", headers: created.headers, body: bytes as BodyInit })
      if (!sent.ok) throw new Error(`Upload failed (${sent.status})`)
      await api(`media/${created.id}/complete`)
      return created.id
    },
    async create(title, changes) {
      const id = expect(await db.rpc("create_article", { p_title: title })) as string
      const version = expect(
        await db.rpc("save_revision", { p_article: id, p_expected_version: 1, p_changes: changes })
      ) as number
      return { id, version }
    },
    async publish(id, version) {
      await api(`articles/${id}/publish`, { expectedVersion: version })
    },
  }
}

try {
  for (const { slug, result } of await copyPosts(localBlog(), await liveBlog())) console.log(`${result}: /blog/${slug}`)
} catch (error) {
  console.error(`Stopped: ${(error as Error).message}. Run it again once that is fixed.`)
  process.exit(1)
}
