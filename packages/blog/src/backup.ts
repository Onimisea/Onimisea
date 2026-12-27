// Nightly copies of the database and media into a bucket used only for backups.

import { gzipSync } from "node:zlib"

import { PUBLISHED_PREFIX, publishedObjectKey, type Storage } from "./storage.ts"

const DATABASE_COPIES = 30
const DELETED_KEPT_DAYS = 30
/** When each missing file was first noticed. */
const DELETIONS = "media-deleted.json"

const date = (value: Date) => value.toISOString().slice(0, 10)

async function databaseBackups(storage: Storage, bucket: string) {
  const byDate = new Map<string, string[]>()
  for (const { key } of await storage.list(bucket, "database/")) {
    const day = key.split("/")[1]!
    byDate.set(day, [...(byDate.get(day) ?? []), key])
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b))
}

export async function backupDatabase(
  storage: Storage,
  bucket: string,
  files: { name: string; content: Uint8Array }[],
  now = new Date()
) {
  const empty = files.find((file) => file.content.length === 0)
  if (empty) throw new Error(`The dump ${empty.name} is empty`)
  for (const file of files) {
    await storage.put(
      bucket,
      `database/${date(now)}/${file.name}.gz`,
      gzipSync(file.content),
      "application/gzip"
    )
  }
  for (const [, keys] of (await databaseBackups(storage, bucket)).slice(
    0,
    -DATABASE_COPIES
  )) {
    for (const key of keys) await storage.remove(bucket, key)
  }
}

export async function latestDatabaseBackup(storage: Storage, bucket: string) {
  const latest = (await databaseBackups(storage, bucket)).at(-1)
  return latest ? { date: latest[0], keys: latest[1] } : null
}

export async function backupMedia(
  storage: Storage,
  {
    source,
    backup,
    now = new Date(),
  }: { source: string; backup: string; now?: Date }
) {
  const originals = (await storage.list(source)).filter(({ key }) => !key.startsWith(PUBLISHED_PREFIX))
  const copies = new Map(
    (await storage.list(backup, "media/")).map((o) => [
      o.key.slice("media/".length),
      o,
    ])
  )
  // More likely a wrong setting or an outage than every file deleted: fail so it is noticed.
  if (originals.length === 0 && copies.size > 1) {
    throw new Error("The media bucket looks empty; nothing was changed")
  }

  let copied = 0
  for (const original of originals) {
    const copy = copies.get(original.key)
    if (copy?.size === original.size && copy.etag === original.etag) continue
    await storage.copy(source, backup, original.key, `media/${original.key}`)
    copied++
  }

  const marked: Record<string, string> = (await storage.head(backup, DELETIONS))
    ? JSON.parse(new TextDecoder().decode(await storage.get(backup, DELETIONS)))
    : {}
  const present = new Set(originals.map((o) => o.key))
  const deleted: Record<string, string> = {}
  let removed = 0
  for (const key of copies.keys()) {
    if (present.has(key)) continue
    const since = marked[key] ?? now.toISOString()
    if (now.getTime() - Date.parse(since) > DELETED_KEPT_DAYS * 86_400_000) {
      await storage.remove(backup, `media/${key}`)
      removed++
    } else {
      deleted[key] = since
    }
  }
  await storage.put(
    backup,
    DELETIONS,
    new TextEncoder().encode(JSON.stringify(deleted)),
    "application/json"
  )
  return { copied, removed }
}

// The dump records what was granted, not what was withheld. Without this, the
// restored tables would pick up a new project's "grant everything" defaults.
const NO_DEFAULT_GRANTS = ["TABLES", "FUNCTIONS", "SEQUENCES"]
  .map(
    (kind) =>
      `ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON ${kind} FROM anon, authenticated;`
  )
  .join("\n")

/** One script for a new project, in the order Supabase documents. */
export function restoreScript({
  roles,
  schema,
  data,
}: {
  roles: string
  schema: string
  data: string
}) {
  // Parameter grants need a superuser, and every new project already has them.
  const allowed = roles
    .split("\n")
    .filter((line) => !line.startsWith("GRANT SET ON PARAMETER"))
  // Triggers stay off while the data loads.
  return [
    allowed.join("\n"),
    NO_DEFAULT_GRANTS,
    schema,
    "SET session_replication_role = replica;",
    data,
  ].join("\n")
}

/** Puts the originals back, then recreates the public copies that should exist. */
export async function restoreMedia(
  storage: Storage,
  {
    backup,
    source,
    publicBucket,
    publicKeys,
  }: {
    backup: string
    source: string
    publicBucket: string
    publicKeys: string[]
  }
) {
  const copies = await storage.list(backup, "media/")
  for (const { key } of copies) {
    await storage.copy(backup, source, key, key.slice("media/".length))
  }
  for (const key of publicKeys) await storage.copy(source, publicBucket, key, publishedObjectKey(source, publicBucket, key))
  return { restored: copies.length, republished: publicKeys.length }
}
