// Runs against a real S3 endpoint: the one in the local Supabase stack.
//   eval "$(npx supabase status -o env)" && npm test
import assert from "node:assert/strict"
import { before, describe, test } from "node:test"

import { createStorage } from "../src/storage.ts"

const endpoint = process.env.STORAGE_S3_URL
const config = {
  endpoint: endpoint ?? "http://localhost",
  accessKeyId: process.env.S3_PROTOCOL_ACCESS_KEY_ID ?? "none",
  secretAccessKey: process.env.S3_PROTOCOL_ACCESS_KEY_SECRET ?? "none",
  region: process.env.S3_PROTOCOL_REGION ?? "local",
}

describe(
  "storage",
  { skip: endpoint ? false : "no local S3 endpoint configured" },
  () => {
    const storage = createStorage(config)
    const key = `test-${Date.now()}.png`
    const data = new TextEncoder().encode("0123456789")

    before(async () => {
      await storage.createBucket("test-private")
      await storage.createBucket("test-public")
    })

    test("uploads through a signed address, only with the declared type and size", async () => {
      const url = await storage.signUpload("test-private", key, {
        type: "image/png",
        size: data.length,
      })
      const put = (body: Uint8Array, type: string) =>
        fetch(url, {
          method: "PUT",
          headers: { "content-type": type },
          body: body as BodyInit,
        })
      assert.equal((await put(data, "text/html")).ok, false)
      assert.equal((await put(new Uint8Array(11), "image/png")).ok, false)
      assert.equal((await put(data, "image/png")).ok, true)
      assert.deepEqual(await storage.head("test-private", key), {
        size: 10,
        type: "image/png",
      })
    })

    test("reads the start of a file", async () => {
      assert.equal(
        new TextDecoder().decode(
          await storage.readStart("test-private", key, 4)
        ),
        "0123"
      )
    })

    test("serves a private file only through a signed address", async () => {
      const url = await storage.signDownload("test-private", key)
      assert.equal(await (await fetch(url)).text(), "0123456789")
      assert.equal((await fetch(url.split("?")[0]!)).ok, false)
    })

    test("copies, lists and deletes", async () => {
      await storage.copy("test-private", "test-public", key)
      assert.deepEqual(await storage.head("test-public", key), {
        size: 10,
        type: "image/png",
      })
      assert.ok(
        (await storage.list("test-public", "test-")).some(
          (object) => object.key === key
        )
      )
      await storage.remove("test-public", key)
      await storage.remove("test-public", key)
      assert.equal(await storage.head("test-public", key), null)
    })

    test("writes and reads whole files", async () => {
      await storage.put(
        "test-private",
        "dumps/a.txt",
        new TextEncoder().encode("dump"),
        "text/plain"
      )
      assert.equal(
        new TextDecoder().decode(
          await storage.get("test-private", "dumps/a.txt")
        ),
        "dump"
      )
      await storage.remove("test-private", "dumps/a.txt")
      await assert.rejects(
        storage.get("test-private", "dumps/a.txt"),
        /404|400/
      )
      await assert.rejects(
        storage.copy("test-private", "test-public", "missing")
      )
    })
  }
)
