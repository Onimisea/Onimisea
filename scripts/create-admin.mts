// Creates your admin sign-in.
//   npm run create-admin            on this computer
//   npm run create-admin -- --live  in production
import { createOwner, passwordProblem } from "../packages/blog/src/owner.ts"
import { liveProject, localProject } from "./admin-project.mts"
import { ask, done } from "./ask.mts"

if (process.argv.includes("--help")) {
  console.log("npm run create-admin            (local Supabase)")
  console.log("npm run create-admin -- --live  (production Supabase)")
  process.exit(0)
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error(
    "Run this command in an interactive terminal so your password stays hidden."
  )
  process.exit(1)
}

try {
  const live = process.argv.includes("--live")
  if (live) console.log("Connecting to Onimisea production…")
  const project = live ? liveProject() : localProject()
  const email = await ask("Your email")
  const password = await ask(
    "Password (hidden): 8 or more, with A-Z, a-z, a number and a symbol",
    true
  )
  const problem = passwordProblem(password)
  if (problem) throw new Error(problem)
  await createOwner({ ...project, email, password })
  console.log("Done. Sign in with that email and password.")
} catch (error) {
  console.error(`Not created: ${(error as Error).message}`)
  process.exitCode = 1
} finally {
  done()
}
