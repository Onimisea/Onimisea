// Resets the local database, then runs the database tests and the backend tests
// against the local Supabase stack. Needs `npx supabase start` first. The
// website's tests need its preview server and are run separately.
import { execFileSync } from "node:child_process"

const run = (args: string[], env = process.env) =>
  execFileSync("npx", args, { stdio: "inherit", env })

const status = execFileSync("npx", ["supabase", "status", "-o", "env"], {
  encoding: "utf8",
})
const local = Object.fromEntries(
  [...status.matchAll(/^([A-Z0-9_]+)="(.*)"$/gm)].map(([, key, value]) => [
    key,
    value,
  ])
)

run(["supabase", "db", "reset"])
run(["supabase", "test", "db"])
const workspaces = ["@workspace/blog", "@workspace/ui", "admin", "keep-alive"]
execFileSync("npm", ["test", ...workspaces.flatMap((name) => ["-w", name])], {
  stdio: "inherit",
  env: { ...process.env, ...local },
})
