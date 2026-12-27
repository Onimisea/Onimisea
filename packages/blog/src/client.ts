import { createClient, type SupabaseClient } from "@supabase/supabase-js"

import type { Database } from "./database.types.ts"

export type BlogClient = SupabaseClient<Database>

const server = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
}

/** Reads only what visitors may see. */
export function createPublicClient(url: string, anonKey: string): BlogClient {
  return createClient<Database>(url, anonKey, { auth: server })
}

/** Acts as the signed-in person; the database decides what they may do. */
export function createUserClient(
  url: string,
  anonKey: string,
  accessToken: string
): BlogClient {
  return createClient<Database>(url, anonKey, {
    auth: server,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  })
}

export class DatabaseError extends Error {
  code: string
  constructor(error: { message: string; code?: string }) {
    super(error.message)
    this.name = "DatabaseError"
    this.code = error.code ?? ""
  }
}

/** The data of a successful call; a failed one throws, never looks empty. */
export function expect<T>(result: {
  data: T
  error: { message: string; code?: string } | null
}): NonNullable<T> {
  if (result.error) throw new DatabaseError(result.error)
  return result.data as NonNullable<T>
}
