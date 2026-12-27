// Resets an existing owner without creating or deleting an account.
import { passwordProblem, resetOwner } from "../packages/blog/src/owner.ts"
import { liveProject, localProject } from "./admin-project.mts"
import { ask, done } from "./ask.mts"

if (process.argv.includes("--help")) {
  console.log("npm run reset-admin            (local Supabase)")
  console.log("npm run reset-admin -- --live  (production Supabase)")
  process.exit(0)
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error(
    "Run this command in an interactive terminal so credentials stay hidden."
  )
  process.exit(1)
}

try {
  const live = process.argv.includes("--live")
  if (live) console.log("Connecting to Onimisea production…")
  const project = live ? liveProject() : localProject()
  const email = await ask("Existing owner email")
  const password = await ask(
    "New password (hidden): 8 or more, with A-Z, a-z, a number and a symbol",
    true
  )
  const problem = passwordProblem(password)
  if (problem) throw new Error(problem)
  const confirmation = await ask("Confirm new password (hidden)", true)
  if (confirmation !== password) throw new Error("Passwords do not match")
  if (
    live &&
    (await ask(
      `Reset the production owner password for ${email} on ${project.url}? Type RESET to continue`
    )) !== "RESET"
  ) {
    console.log("Cancelled. No password was changed.")
  } else {
    await resetOwner({ ...project, email, password })
    console.log("Done. Sign in using your existing email and new password.")
  }
} catch (error) {
  console.error(`Password reset failed: ${(error as Error).message}`)
  process.exitCode = 1
} finally {
  done()
}
