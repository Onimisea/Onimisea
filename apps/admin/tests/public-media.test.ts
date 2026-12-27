import assert from "node:assert/strict"
import { test } from "node:test"
import { publishedObjectKey } from "@workspace/blog/storage"
import { servePublicMedia } from "../lib/public-media.ts"

const key = "4f843b91-5765-44e8-a101-73ce633113a4.mp4"

test("published copies have a separate key even in the same private R2 bucket", () => {
  assert.equal(publishedObjectKey("onimisea-media", "onimisea-media", key), `published/${key}`)
  assert.equal(publishedObjectKey("local-private", "local-public", key), key)
})

test("denies draft media, unknown keys and path traversal before reading storage", async () => {
  let lookedUp = 0
  const deps = {
    lookup: async () => { lookedUp++; return null },
    read: async () => { throw new Error("must not access storage") },
  }
  const request = new Request("https://admin.onimisea.com/api/public-media/asset")
  assert.equal((await servePublicMedia(request, key, deps)).status, 404)
  assert.equal((await servePublicMedia(request, `../${key}`, deps)).status, 404)
  assert.equal(lookedUp, 1)
})

test("streams published media, including byte ranges, with safe response headers", async () => {
  const request = new Request("https://admin.onimisea.com/api/public-media/asset", { headers: { range: "bytes=0-2", authorization: "Bearer ignored" } })
  const response = await servePublicMedia(request, key, {
    lookup: async (found) => { assert.equal(found, key); return { mime_type: "video/mp4" } },
    read: async (found, method, range) => {
      assert.equal(found, key)
      assert.equal(method, "GET")
      assert.equal(range, "bytes=0-2")
      return new Response("abc", { status: 206, headers: { "content-range": "bytes 0-2/10", "content-length": "3", "content-type": "text/html", "set-cookie": "hidden=1" } })
    },
  })
  assert.equal(response.status, 206)
  assert.equal(response.headers.get("content-type"), "video/mp4")
  assert.equal(response.headers.get("content-range"), "bytes 0-2/10")
  assert.equal(response.headers.get("cache-control"), "no-store")
  assert.equal(response.headers.get("access-control-allow-origin"), "*")
  assert.equal(response.headers.get("set-cookie"), null)
  assert.equal(await response.text(), "abc")
})

test("supports HEAD without returning the media body and hides upstream failures", async () => {
  const request = new Request("https://admin.onimisea.com/api/public-media/asset", { method: "HEAD" })
  const lookup = async () => ({ mime_type: "video/mp4" })
  const response = await servePublicMedia(request, key, {
    lookup,
    read: async (_, method) => { assert.equal(method, "HEAD"); return new Response(null, { headers: { "content-length": "15" } }) },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("content-length"), "15")
  assert.equal(await response.text(), "")
  const unavailable = await servePublicMedia(request, key, { lookup, read: async () => { throw new Error("private credentials") } })
  assert.equal(unavailable.status, 503)
  assert.equal(await unavailable.text(), "")
})

test("publishing and withdrawing in one bucket never overwrite or remove the original", async () => {
  const { promote, cleanup } = await import("../lib/media.ts")
  const asset = { id: "asset", object_key: "a.png", mime_type: "image/png", byte_size: 8, status: "ready" }
  const copied: string[][] = []
  const removed: string[][] = []
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: async () => ({ data: asset, error: null }),
    update: () => chain,
    lt: async () => ({ data: [], error: null }),
    then: (resolve: (value: unknown) => void) => resolve({ data: null, error: null }),
  }
  const context = {
    privateBucket: "onimisea-media", publicBucket: "onimisea-media",
    db: { from: () => chain, rpc: async () => ({ data: [{ id: asset.id, object_key: asset.object_key }], error: null }) },
    storage: {
      head: async () => ({ size: 8, type: "image/png" }),
      readStart: async () => Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      copy: async (...args: string[]) => { copied.push(args) },
      remove: async (...args: string[]) => { removed.push(args) },
    },
  } as unknown as import("../lib/http.ts").Context
  await promote(context, asset.id)
  await cleanup(context)
  assert.deepEqual(copied, [["onimisea-media", "onimisea-media", "a.png", "published/a.png"]])
  assert.deepEqual(removed, [["onimisea-media", "published/a.png"]])
})
