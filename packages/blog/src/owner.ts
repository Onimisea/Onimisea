// Manages editorial accounts. Needs the service role key: run it from a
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

type OwnerCredentials = {
  url: string
  serviceKey: string
  email: string
  password: string
}

export async function createOwner(input: OwnerCredentials) {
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

/** Changes the password of an existing owner without touching their staff row. */
export async function resetOwner(input: OwnerCredentials, fetcher: typeof fetch = fetch) {
  const problem = passwordProblem(input.password)
  if (problem) throw new Error(problem)
  const email = input.email.trim().toLowerCase()
  if (!email) throw new Error("Enter the owner's email address")

  const client = createClient<Database>(input.url, input.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetcher },
  })
  // Look up owners first, not every authenticated user. Never promote or
  // recreate an account, and stop on a failed lookup or an ambiguous match.
  const owners = expect(await client.from("staff").select("user_id").eq("role", "owner"))
  const matches: string[] = []
  for (const { user_id } of owners) {
    const { data, error } = await client.auth.admin.getUserById(user_id)
    if (error) throw new Error(error.message)
    const { user } = data
    if (!user || user.id !== user_id) throw new Error("Owner lookup did not return the expected user")
    if (user.email?.toLowerCase() === email) matches.push(user_id)
  }
  const [id] = matches
  if (!id) throw new Error("No owner account found for this email")
  if (matches.length !== 1) throw new Error("Multiple owner accounts matched; no password was changed")

  const { data, error } = await client.auth.admin.updateUserById(id, { password: input.password })
  if (error) throw new Error(error.message)
  const { user } = data
  if (user?.id !== id) throw new Error("Supabase did not confirm the password update for the expected owner")
  return id
}
