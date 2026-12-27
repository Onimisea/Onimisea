// Prepares the admin to run on this computer: starts local Supabase, writes
// apps/admin/.env, creates the two media buckets and a local sign-in.
// Run with `npm run setup:local`. Needs Docker. Touches nothing online.
import { createClient } from "@supabase/supabase-js"
import { execFileSync } from "node:child_process"
import { existsSync, writeFileSync } from "node:fs"

import { createOwner } from "../packages/blog/src/owner.ts"
import { createStorage } from "../packages/blog/src/storage.ts"

const EMAIL = "owner@example.test"
const PASSWORD = "Local-only-password-1"
const BUCKETS = ["onimisea-media-private", "onimisea-media-public"]

execFileSync("npx", ["supabase", "start"], { stdio: "ignore" })
const status = execFileSync("npx", ["supabase", "status", "-o", "env"], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "ignore"],
})
const local = Object.fromEntries(
  [...status.matchAll(/^([A-Z0-9_]+)="(.*)"$/gm)].map(([, key, value]) => [
    key,
    value,
  ])
) as Record<string, string>

const file = "apps/admin/.env"
if (existsSync(file)) console.log(`Keeping your existing ${file}`)
else
  writeFileSync(
    file,
    [
      `SUPABASE_URL=${local.API_URL}`,
      `SUPABASE_ANON_KEY=${local.ANON_KEY}`,
      `R2_ENDPOINT=${local.STORAGE_S3_URL}`,
      `R2_ACCESS_KEY_ID=${local.S3_PROTOCOL_ACCESS_KEY_ID}`,
      `R2_SECRET_ACCESS_KEY=${local.S3_PROTOCOL_ACCESS_KEY_SECRET}`,
      "R2_REGION=local",
      `R2_PRIVATE_BUCKET=${BUCKETS[0]}`,
      `R2_PUBLIC_BUCKET=${BUCKETS[1]}`,
      "",
    ].join("\n")
  )

const storage = createStorage({
  endpoint: local.STORAGE_S3_URL!,
  accessKeyId: local.S3_PROTOCOL_ACCESS_KEY_ID!,
  secretAccessKey: local.S3_PROTOCOL_ACCESS_KEY_SECRET!,
  region: "local",
})
for (const bucket of BUCKETS)
  await storage.createBucket(bucket).catch((error: Error) => {
    console.log(`Bucket ${bucket} not created: ${error.message}`)
  })

// The website reads published media straight from the public bucket.
const { error: opened } = await createClient(local.API_URL!, local.SERVICE_ROLE_KEY!)
  .storage.updateBucket(BUCKETS[1]!, { public: true })
if (opened) console.log(`Public bucket not opened: ${opened.message}`)

const website = "apps/home/.env"
if (existsSync(website)) console.log(`Keeping your existing ${website}`)
else
  writeFileSync(
    website,
    [
      `SUPABASE_URL=${local.API_URL}`,
      `SUPABASE_ANON_KEY=${local.ANON_KEY}`,
      `MEDIA_URL=${local.API_URL}/storage/v1/object/public/${BUCKETS[1]}`,
      "",
    ].join("\n")
  )

await createOwner({
  url: local.API_URL!,
  serviceKey: local.SERVICE_ROLE_KEY!,
  email: EMAIL,
  password: PASSWORD,
}).catch((error: Error) => {
  if (!/already/i.test(error.message)) throw error
})

console.log(`Ready. Now run: npm run dev -w admin
Open http://localhost:3001 and sign in with ${EMAIL} / ${PASSWORD}`)
