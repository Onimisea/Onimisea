// Nightly: dumps the database and copies new or changed media to the backup
// bucket. Needs Docker (the Supabase CLI runs pg_dump in it).
import { execFileSync } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { backupDatabase, backupMedia } from "../src/backup.ts"
import { setting, storageFromEnv } from "./settings.ts"

const database = setting("SUPABASE_DB_URL")
const backup = setting("R2_BACKUP_BUCKET")
const source = setting("R2_PRIVATE_BUCKET")
const storage = storageFromEnv()

const folder = await mkdtemp(join(tmpdir(), "onimisea-backup-"))
try {
  const dumps = [
    ["roles.sql", "--role-only"],
    ["schema.sql"],
    // Accounts and blog content. Media is in R2, not Supabase Storage.
    ["data.sql", "--data-only", "--use-copy", "--schema", "auth,public"],
  ] as const
  const files = []
  for (const [name, ...flags] of dumps) {
    const path = join(folder, name)
    try {
      execFileSync(
        "npx",
        ["supabase", "db", "dump", "--db-url", database, "-f", path, ...flags],
        { stdio: "pipe" }
      )
    } catch {
      // The command line holds the database password: never print it.
      throw new Error(`Could not dump ${name}`)
    }
    files.push({ name, content: await readFile(path) })
  }
  await backupDatabase(storage, backup, files)
  console.log("Database backed up")
} finally {
  await rm(folder, { recursive: true, force: true })
}

const { copied, removed } = await backupMedia(storage, { source, backup })
console.log(`Media: ${copied} copied, ${removed} expired copies removed`)
