import { describe, expect, it, vi } from "vitest"

import { createApi } from "../../lib/client/api.ts"

const respond = (status: number, body: unknown) => vi.fn(async () => Response.json(body, { status }))

describe("admin server calls", () => {
  it("sends the session token and the body to the right address", async () => {
    const send = respond(200, { version: 3 })
    const api = createApi(async () => "token", send)
    await expect(api.publish("a1", 2, "2027-01-01T00:00:00Z")).resolves.toEqual({ version: 3 })
    await api.withdraw("a1", 3, "archive")
    await api.createUpload({ type: "image/png", size: 1, name: "a.png" })
    await api.completeUpload("m1")
    await api.mediaUrl("m1")
    await api.promote("m1")
    await api.deleteMedia("m1")
    await api.cleanup()
    await api.preview("a1")
    const calls = send.mock.calls as unknown as [string, RequestInit][]
    expect(calls.map(([url, init]) => `${init.method} ${url}`)).toEqual([
      "POST /api/articles/a1/publish",
      "POST /api/articles/a1/withdraw",
      "POST /api/media",
      "POST /api/media/m1/complete",
      "GET /api/media/m1/url",
      "POST /api/media/m1/promote",
      "DELETE /api/media/m1",
      "POST /api/media/cleanup",
      "GET /api/articles/a1/preview",
    ])
    expect(new Headers(calls[0]![1].headers).get("authorization")).toBe("Bearer token")
    expect(JSON.parse(String(calls[0]![1].body))).toEqual({ expectedVersion: 2, publishAt: "2027-01-01T00:00:00Z" })
  })

  it("passes on the reason and status of a refusal", async () => {
    const api = createApi(async () => "t", respond(422, { error: "Not valid", details: ["x"] }))
    await expect(api.publish("a1", 1)).rejects.toMatchObject({ message: "Not valid", status: 422, details: ["x"] })
    await expect(createApi(async () => "t", respond(409, {})).publish("a1", 1)).rejects.toMatchObject({ code: "PT409" })
    await expect(createApi(async () => "t", vi.fn(async () => new Response("<html>", { status: 500 }))).cleanup()).rejects.toThrow("Something went wrong")
  })
})
