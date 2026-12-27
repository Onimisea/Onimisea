"use client"

import { createClient } from "@supabase/supabase-js"
import type { Database } from "@workspace/blog/database.types"
import { useState, type ReactNode } from "react"

import { ClientContext } from "./client-context.ts"

/** Settings arrive from the server, so one build works in any environment. */
export function ClientProvider({ url, anonKey, children }: { url: string; anonKey: string; children: ReactNode }) {
  const [client] = useState(() => createClient<Database>(url, anonKey))
  return <ClientContext.Provider value={client}>{children}</ClientContext.Provider>
}
