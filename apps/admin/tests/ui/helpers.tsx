import { render, type RenderResult } from "@testing-library/react"
import type { ReactElement } from "react"
import { vi, type Mock } from "vitest"

import { AdminContext, type Admin } from "../../features/session/context.ts"

export const fakeApi = (): Record<keyof Admin["api"], Mock> => ({
  createUpload: vi.fn(),
  completeUpload: vi.fn(),
  mediaUrl: vi.fn(async (id: string) => ({ url: `/signed/${id}` })),
  promote: vi.fn(async () => ({})),
  deleteMedia: vi.fn(async () => ({})),
  cleanup: vi.fn(async () => ({ withdrawn: 0, abandoned: 0 })),
  preview: vi.fn(),
  publish: vi.fn(async () => ({ version: 5, cleanupPending: false })),
  withdraw: vi.fn(async () => ({ version: 6, cleanupPending: false })),
})

export function renderAdmin(element: ReactElement, setup?: (api: ReturnType<typeof fakeApi>) => void): RenderResult & { api: ReturnType<typeof fakeApi>; admin: Admin } {
  const api = fakeApi()
  setup?.(api)
  const admin: Admin = { db: {} as Admin["db"], api, email: "owner@example.test", signOut: vi.fn(async () => {}) }
  return { api, admin, ...render(<AdminContext.Provider value={admin}>{element}</AdminContext.Provider>) }
}

export const asset = (id: string, over: object = {}) => ({
  id, kind: "image", mime_type: "image/png", byte_size: 2048, original_name: `${id}.png`, status: "ready",
  object_key: `${id}.png`, width: 10, height: 10, duration_seconds: null, public_at: null, created_at: "2026-12-01T00:00:00Z", uploaded_by: null, ...over,
})
