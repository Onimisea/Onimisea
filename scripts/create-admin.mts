// Creates your admin sign-in. Asks for what it needs.
//   npm run create-admin            on this computer
//   npm run create-admin -- --live  in your real Supabase project
import { execFileSync } from "node:child_process"

import { createOwner, passwordProblem } from "../packages/blog/src/owner.ts"
import { ask, done } from "./ask.mts"

function localProject() {
  try {
    const status = execFileSync("npx", ["supabase", "status", "-o", "env"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
    const read = (name: string) =>
      status.match(new RegExp(`^${name}="(.*)"$`, "m"))![1]!
    return { url: read("API_URL"), serviceKey: read("SERVICE_ROLE_KEY") }
  } catch {
    console.error("Local Supabase is not running. Run: npm run setup:local")
    process.exit(1)
  }
}

const project = process.argv.includes("--live")
  ? {
      url: await ask("Supabase project URL"),
      serviceKey: await ask("Service role key (hidden)", true),
    }
  : localProject()
const email = await ask("Your email")
const password = await ask("Password (hidden): 8 or more, with A-Z, a-z, a number and a symbol", true)
done()

const problem = passwordProblem(password)
if (problem) {
  console.error(`${problem}. Nothing was created.`)
  process.exit(1)
}
try {
  await createOwner({ ...project, email, password })
  console.log("Done. Sign in with that email and password.")
} catch (error) {
  console.error(`Not created: ${(error as Error).message}`)
  process.exit(1)
}
