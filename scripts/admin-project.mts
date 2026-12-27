import { execFileSync } from "node:child_process"

// Public project identity, fixed so a local link to a different project cannot
// accidentally redirect an owner operation to it.
const PRODUCTION_REF = "eatxwlfjqcumefeseywe"
const PRODUCTION_URL = `https://${PRODUCTION_REF}.supabase.co`

function supabase(args: string[]) {
  return execFileSync("npx", ["--no-install", "supabase", ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    timeout: 60_000,
  })
}

// The CLI uses its existing authenticated session. Keys stay in process memory;
// never log the command output, write it to disk, or ask users to paste it.
export function liveProject(run: (args: string[]) => string = supabase) {
  let output: string
  try {
    output = run([
      "projects",
      "api-keys",
      "--project-ref",
      PRODUCTION_REF,
      "--reveal",
      "--output",
      "json",
    ])
  } catch {
    throw new Error(
      "Could not retrieve Onimisea's production credentials. Check your connection and Supabase CLI login. If needed, run: npx supabase login"
    )
  }

  let keys: unknown
  try {
    keys = JSON.parse(output)
  } catch {
    throw new Error(
      "Unexpected response from Supabase CLI; no operation was performed"
    )
  }
  if (!Array.isArray(keys)) {
    throw new Error(
      "Unexpected response from Supabase CLI; no operation was performed"
    )
  }
  const entries = keys.filter(
    (key): key is { name: string; api_key: string } =>
      key !== null &&
      typeof key === "object" &&
      typeof key.name === "string" &&
      typeof key.api_key === "string"
  )
  const legacy = entries.find(
    (key) =>
      key.name === "service_role" &&
      /^[\w-]+\.[\w-]+\.[\w-]+$/.test(key.api_key)
  )
  const secret = entries.find((key) =>
    /^sb_secret_[\w-]{20,}$/.test(key.api_key)
  )
  const serviceKey = legacy?.api_key ?? secret?.api_key
  if (!serviceKey)
    throw new Error(
      "No usable privileged API key was returned for the production project"
    )
  return { url: PRODUCTION_URL, serviceKey }
}

// Reads the trusted local stack's credentials without printing them.
export function localProject() {
  try {
    const status = supabase(["status", "-o", "env"])
    const read = (name: string) =>
      status.match(new RegExp(`^${name}="(.*)"$`, "m"))![1]!
    return { url: read("API_URL"), serviceKey: read("SERVICE_ROLE_KEY") }
  } catch {
    throw new Error("Local Supabase is not running. Run: npm run setup:local")
  }
}
