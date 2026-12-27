// Settings of the local Supabase stack, from `npx supabase status -o env`.
import { createOwner } from "../../src/owner.ts"
import { createPublicClient, createUserClient } from "../../src/client.ts"

export const local = {
  url: process.env.API_URL ?? "",
  anonKey: process.env.ANON_KEY ?? "",
  serviceKey: process.env.SERVICE_ROLE_KEY ?? "",
}
export const skip = local.url
  ? false
  : "the local Supabase stack is not configured"

export const unique = () => crypto.randomUUID().slice(0, 8)
export const password = "Local-test-password-1"

export async function signedIn(email: string) {
  const client = createPublicClient(local.url, local.anonKey)
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  })
  if (error) throw error
  return {
    client: createUserClient(
      local.url,
      local.anonKey,
      data.session.access_token
    ),
    token: data.session.access_token,
  }
}

export async function newOwner() {
  const email = `owner-${unique()}@example.test`
  await createOwner({
    url: local.url,
    serviceKey: local.serviceKey,
    email,
    password,
  })
  return signedIn(email)
}

export const body = (text: string) => ({
  type: "doc" as const,
  content: [
    {
      type: "paragraph",
      attrs: { id: "p1" },
      content: [{ type: "text", text }],
    },
  ],
})
