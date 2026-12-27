import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const required = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "R2_ENDPOINT", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"] as const

/** Cloudflare Builds supplies one encrypted JSON variable. Only declared runtime secrets are uploaded. */
export function withDeploymentSecrets<T>(input: string | undefined, deploy: (file: string) => T): T {
  let entries: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(input ?? "")
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error()
    entries = parsed as Record<string, unknown>
  } catch {
    throw new Error("Set the encrypted ADMIN_SECRETS_JSON build variable to the production secrets JSON")
  }
  const values: Record<string, string> = {}
  for (const key of required) {
    const value = entries[key]
    if (typeof value !== "string" || !value.trim()) throw new Error(`ADMIN_SECRETS_JSON is missing ${key}`)
    values[key] = value
  }
  if (!values.SUPABASE_ANON_KEY?.startsWith("sb_publishable_"))
    throw new Error("ADMIN_SECRETS_JSON must use the Supabase publishable key")
  const folder = mkdtempSync(join(tmpdir(), "onimisea-admin-secrets-"))
  const file = join(folder, "secrets.json")
  try {
    writeFileSync(file, JSON.stringify(values), { mode: 0o600, flag: "wx" })
    return deploy(file)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
