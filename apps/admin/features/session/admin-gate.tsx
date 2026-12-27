"use client"

import type { ReactNode } from "react"

import { useClient } from "./client-context.ts"
import { SessionGate } from "./session-gate.tsx"

export function AdminGate({ children }: { children: ReactNode }) {
  return <SessionGate client={useClient()}>{children}</SessionGate>
}
