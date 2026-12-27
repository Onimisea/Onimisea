// Restores the latest backup into a NEW, empty Supabase project.
//   node scripts/restore.ts database   (needs RESTORE_DB_URL)
//   node scripts/restore.ts media      (also needs R2_PUBLIC_BUCKET)
// PSQL overrides the psql command, e.g. "docker exec -i <container> psql".
import { execFileSync } from "node:child_process"
import { gunzipSync } from "node:zlib"

import {
  latestDatabaseBackup,
  restoreMedia,
  restoreScript,
} from "../src/backup.ts"
import { setting, storageFromEnv } from "./settings.ts"

const [command = "psql", ...prefix] = (process.env.PSQL ?? "psql").split(" ")
const psql = (args: string[], input?: string) => {
  try {
    return execFileSync(
      command,
      [
        ...prefix,
        "--dbname",
        setting("RESTORE_DB_URL"),
        "-v",
        "ON_ERROR_STOP=1",
        ...args,
      ],
      {
        input,
        encoding: "utf8",
        maxBuffer: 1024 * 1024 * 1024,
        stdio: ["pipe", "pipe", "inherit"],
      }
    )
  } catch {
    // The command line holds the database password: never print it.
    throw new Error("psql failed; see the message above")
  }
}

const what = process.argv[2]
const storage = storageFromEnv()
const backup = setting("R2_BACKUP_BUCKET")

if (what === "database") {
  const latest = await latestDatabaseBackup(storage, backup)
  if (!latest) throw new Error("There is no database backup")
  const read = async (name: string) =>
    gunzipSync(
      await storage.get(backup, `database/${latest.date}/${name}.gz`)
    ).toString()
  const sql = restoreScript({
    roles: await read("roles.sql"),
    schema: await read("schema.sql"),
    data: await read("data.sql"),
  })
  // All or nothing.
  psql(["--single-transaction", "--quiet"], sql)
  console.log(`Restored the database from ${latest.date}`)
} else if (what === "media") {
  const publicKeys = psql([
    "-At",
    "-c",
    "select object_key from public.media_assets where public_at is not null",
  ])
    .split("\n")
    .filter(Boolean)
  const result = await restoreMedia(storage, {
    backup,
    source: setting("R2_PRIVATE_BUCKET"),
    publicBucket: setting("R2_PUBLIC_BUCKET"),
    publicKeys,
  })
  console.log(
    `Restored ${result.restored} files, ${result.republished} of them public again`
  )
} else {
  throw new Error('Say what to restore: "database" or "media"')
}
