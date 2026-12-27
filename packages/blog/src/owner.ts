// Creates an editorial account. Needs the service role key: run it from a
// trusted machine only, never from an application.
import { createClient } from "@supabase/supabase-js"

import type { Database } from "./database.types.ts"
import { expect } from "./client.ts"

export const PASSWORD_RULE =
  "at least 8 characters with an uppercase letter, a lowercase letter, a number and a symbol"

/** What is wrong with a password, or null if it may be used. */
export function passwordProblem(password: string) {
  // ASCII punctuation, which is what Supabase counts as a symbol.
  const needed = [/.{8}/, /[A-Z]/, /[a-z]/, /[0-9]/, /[!-/:-@[-`{-~]/]
  return needed.every((pattern) => pattern.test(password))
    ? null
    : `Use ${PASSWORD_RULE}`
}

export async function createOwner(input: {
  url: string
  serviceKey: string
  email: string
  password: string
}) {
  const problem = passwordProblem(input.password)
  if (problem) throw new Error(problem)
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
