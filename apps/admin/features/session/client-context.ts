"use client"

import type { BlogClient } from "@workspace/blog/client"
import { createContext, useContext } from "react"

export const ClientContext = createContext<BlogClient | null>(null)

/** The browser's Supabase client, signed in or not. */
export function useClient() {
  const client = useContext(ClientContext)
  if (!client) throw new Error("The database client is not set up")
  return client
}
