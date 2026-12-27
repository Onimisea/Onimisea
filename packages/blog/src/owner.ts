// Creates an editorial account. Needs the service role key: run it from a
// trusted machine only, never from an application.
import { createClient } from "@supabase/supabase-js"

import type { Database } from "./database.types.ts"
import { expect } from "./client.ts"

export async function createOwner(input: {
  url: string
  serviceKey: string
  email: string
  password: string
}) {
  const client = createClient<Database>(input.url, input.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { data, error } = await client.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
  })
  if (error) throw new Error(error.message)
  expect(await client.from("staff").insert({ user_id: data.user.id }))
  return data.user.id
}
