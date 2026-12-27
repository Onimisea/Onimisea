"use client"

import type { BlogClient } from "@workspace/blog/client"
import { createContext, useContext } from "react"

import type { AdminApi } from "../../lib/client/api.ts"

/** What every signed-in screen works with. */
export interface Admin {
  db: BlogClient
  api: AdminApi
  email: string
  signOut: () => Promise<void>
}

export const AdminContext = createContext<Admin | null>(null)

export function useAdmin() {
  const admin = useContext(AdminContext)
  if (!admin) throw new Error("This screen needs a signed-in session")
  return admin
}
