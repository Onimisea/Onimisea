// Calls to the admin server, for the work that needs the storage keys.

import type { ContentDocument } from "@workspace/blog/content"
import type { Revision } from "../../features/articles/data.ts"
import type { UploadApi } from "../../features/media/upload.ts"

export class ApiError extends Error {
  status: number
  details?: string[]
  /** Matches the database's code, so conflicts are handled the same way. */
  code?: string
  constructor(status: number, message: string, details?: string[]) {
    super(message)
    this.status = status
    this.details = details
    this.code = status === 409 ? "PT409" : undefined
  }
}

export interface Preview {
  article: { publish_at: string | null }
  revision: Omit<Revision, "body"> & { body: ContentDocument }
  media: Record<string, { url: string; kind: "image" | "video" | "captions"; width: number | null; height: number | null }>
}

interface Changed {
  version: number
  cleanupPending: boolean
}

export type AdminApi = ReturnType<typeof createApi>

export function createApi(getToken: () => Promise<string>, send: typeof fetch = (...args) => fetch(...args)) {
  async function call<T>(method: string, path: string, body?: object): Promise<T> {
    const response = await send(`/api/${path}`, {
      method,
      headers: { authorization: `Bearer ${await getToken()}`, "content-type": "application/json" },
      body: body && JSON.stringify(body),
    })
    const data = (await response.json().catch(() => null)) as { error?: string; details?: string[] } | null
    if (!response.ok) {
      throw new ApiError(response.status, data?.error ?? "Something went wrong. Try again", data?.details)
    }
    return data as T
  }

  return {
    createUpload: (file: Parameters<UploadApi["createUpload"]>[0]) =>
      call<Awaited<ReturnType<UploadApi["createUpload"]>>>("POST", "media", file),
    completeUpload: (id: string) => call("POST", `media/${id}/complete`),
    mediaUrl: (id: string) => call<{ url: string }>("GET", `media/${id}/url`),
    promote: (id: string) => call("POST", `media/${id}/promote`),
    deleteMedia: (id: string) => call("DELETE", `media/${id}`),
    cleanup: () => call<{ withdrawn: number; abandoned: number }>("POST", "media/cleanup"),
    preview: (id: string) => call<Preview>("GET", `articles/${id}/preview`),
    publish: (id: string, expectedVersion: number, publishAt?: string) =>
      call<Changed>("POST", `articles/${id}/publish`, { expectedVersion, publishAt }),
    withdraw: (id: string, expectedVersion: number, action: "unpublish" | "archive") =>
      call<Changed>("POST", `articles/${id}/withdraw`, { expectedVersion, action }),
  }
}
