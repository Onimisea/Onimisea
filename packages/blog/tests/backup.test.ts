import assert from "node:assert/strict"
import { before, describe, test } from "node:test"
import { gunzipSync } from "node:zlib"

import {
  backupDatabase,
  backupMedia,
  latestDatabaseBackup,
  restoreMedia,
  restoreScript,
} from "../src/backup.ts"
import { createStorage } from "../src/storage.ts"
import { unique } from "./support/local.ts"

const endpoint = process.env.STORAGE_S3_URL
const run = unique()
const [source, backup, restored, published] = [
  "source",
  "backup",
  "restored",
  "published",
].map((name) => `bk-${name}-${run}`) as [string, string, string, string]
const bytes = (text: string) => new TextEncoder().encode(text)
const day = (n: number) => new Date(Date.UTC(2027, 0, n))

test("builds a restore script a new project accepts", () => {
  const sql = restoreScript({
    roles: `ALTER ROLE "anon" SET "statement_timeout" TO '3s';\nGRANT SET ON PARAMETER "log_min_messages" TO "x";`,
    schema: "CREATE TABLE a ();",
    data: "COPY a FROM stdin;",
  })
  assert.doesNotMatch(sql, /ON PARAMETER/)
  // A new project grants everything by default; that must stop before tables exist.
  for (const kind of ["TABLES", "FUNCTIONS", "SEQUENCES"]) {
    const revoke = sql.indexOf(
      `REVOKE ALL ON ${kind} FROM anon, authenticated;`
    )
    assert.ok(revoke >= 0 && revoke < sql.indexOf("CREATE TABLE"), kind)
  }
  assert.match(
    sql,
    /statement_timeout[\s\S]*CREATE TABLE[\s\S]*session_replication_role = replica;[\s\S]*COPY a/
  )
})

describe(
  "backups",
  { skip: endpoint ? false : "no local S3 endpoint configured" },
  () => {
    const storage = createStorage({
      endpoint: endpoint ?? "http://localhost",
      accessKeyId: process.env.S3_PROTOCOL_ACCESS_KEY_ID ?? "none",
      secretAccessKey: process.env.S3_PROTOCOL_ACCESS_KEY_SECRET ?? "none",
      region: process.env.S3_PROTOCOL_REGION ?? "local",
    })
    const keys = async (bucket: string, prefix = "") =>
      (await storage.list(bucket, prefix)).map((o) => o.key).sort()
    const read = async (bucket: string, key: string) =>
      new TextDecoder().decode(await storage.get(bucket, key))
    const media = (date: Date) =>
      backupMedia(storage, { source, backup, now: date })

    before(async () => {
      for (const bucket of [source, backup, restored, published])
        await storage.createBucket(bucket)
    })

    test("keeps the last 30 days of the database, compressed", async () => {
      assert.equal(await latestDatabaseBackup(storage, backup), null)
      for (let n = 1; n <= 32; n++) {
        await backupDatabase(
          storage,
          backup,
          [{ name: "data.sql", content: bytes(`day ${n}`) }],
          day(n)
        )
      }
      const stored = await keys(backup, "database/")
      assert.equal(stored.length, 30)
      assert.equal(stored[0], "database/2027-01-03/data.sql.gz")
      const latest = await latestDatabaseBackup(storage, backup)
      assert.equal(latest!.date, "2027-02-01")
      assert.equal(
        gunzipSync(await storage.get(backup, latest!.keys[0]!)).toString(),
        "day 32"
      )
      await assert.rejects(
        backupDatabase(
          storage,
          backup,
          [{ name: "data.sql", content: new Uint8Array() }],
          day(33)
        ),
        /empty/
      )
    })

    test("copies only new and changed files", async () => {
      await storage.put(source, "a.png", bytes("one"), "image/png")
      await storage.put(source, "b.png", bytes("two"), "image/png")
      assert.deepEqual(await media(day(1)), { copied: 2, removed: 0 })
      assert.deepEqual(await media(day(2)), { copied: 0, removed: 0 })
      await storage.put(source, "b.png", bytes("changed"), "image/png")
      assert.deepEqual(await media(day(3)), { copied: 1, removed: 0 })
      assert.equal(await read(backup, "media/b.png"), "changed")
    })

    test("keeps a deleted file for 30 days", async () => {
      await storage.remove(source, "b.png")
      assert.deepEqual(await media(day(4)), { copied: 0, removed: 0 })
      assert.deepEqual(await media(day(33)), { copied: 0, removed: 0 })
      assert.deepEqual(await keys(backup, "media/"), [
        "media/a.png",
        "media/b.png",
      ])
      assert.deepEqual(await media(day(35)), { copied: 0, removed: 1 })
      assert.deepEqual(await keys(backup, "media/"), ["media/a.png"])
    })

    test("forgets a deletion when the file comes back", async () => {
      await storage.put(source, "c.png", bytes("three"), "image/png")
      await media(day(1))
      await storage.remove(source, "c.png")
      await media(day(2))
      await storage.put(source, "c.png", bytes("three"), "image/png")
      await media(day(3))
      await storage.remove(source, "c.png")
      assert.deepEqual(
        await media(day(50)),
        { copied: 0, removed: 0 },
        "the clock restarts"
      )
    })

    test("stops if the media bucket suddenly looks empty", async () => {
      await storage.remove(source, "a.png")
      await assert.rejects(media(day(4)), /empty/)
    })

    test("restores originals, then the public copies", async () => {
      const result = await restoreMedia(storage, {
        backup,
        source: restored,
        publicBucket: published,
        publicKeys: ["a.png"],
      })
      assert.deepEqual(await keys(restored), ["a.png", "c.png"])
      assert.deepEqual(await keys(published), ["a.png"])
      assert.deepEqual(result, { restored: 2, republished: 1 })
      assert.equal(await read(published, "a.png"), "one")
    })
  }
)
