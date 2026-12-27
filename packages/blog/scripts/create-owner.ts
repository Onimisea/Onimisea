// Creates the editorial account. Run once, from your own machine:
//   SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… OWNER_EMAIL=… OWNER_PASSWORD=… npm run create-owner -w @workspace/blog
import { createOwner } from "../src/owner.ts"
import { setting } from "./settings.ts"

const password = setting("OWNER_PASSWORD")
if (password.length < 12)
  throw new Error("Use a password of at least 12 characters")

await createOwner({
  url: setting("SUPABASE_URL"),
  serviceKey: setting("SUPABASE_SERVICE_ROLE_KEY"),
  email: setting("OWNER_EMAIL"),
  password,
})
console.log("Owner account created")
