import { describe, expect, it, vi } from "vitest"

import { uploadFile } from "../../features/media/upload.ts"

class FakeRequest {
  static last: FakeRequest
  upload: { onprogress?: (event: object) => void } = {}
  status = 200
  onload?: () => void
  onerror?: () => void
  onabort?: () => void
  headers: Record<string, string> = {}
  opened: string[] = []
  sent?: unknown
  constructor() {
    FakeRequest.last = this
  }
  open(method: string, url: string) {
    this.opened = [method, url]
  }
  setRequestHeader(name: string, value: string) {
    this.headers[name] = value
  }
  send(body: unknown) {
    this.sent = body
  }
  abort() {
    this.onabort?.()
  }
}

const file = new File(["12345"], "a.png", { type: "image/png" })
const api = () => ({
  createUpload: vi.fn(async () => ({ id: "m1", uploadUrl: "https://store/put", headers: { "content-type": "image/png" } })),
  completeUpload: vi.fn(async () => undefined),
})
const start = (deps = api(), signal?: AbortSignal) => {
  const progress = vi.fn()
  const done = uploadFile(deps, file, { progress, signal, createRequest: () => new FakeRequest() as unknown as XMLHttpRequest, measure: async () => ({ width: 4, height: 3 }) })
  return { done, deps, progress }
}
const sent = () => vi.waitFor(() => expect(FakeRequest.last?.sent).toBeDefined())

describe("uploading a file", () => {
  it("sends it straight to storage, reports progress, then verifies it", async () => {
    const { done, deps, progress } = start()
    await sent()
    FakeRequest.last.upload.onprogress!({ lengthComputable: true, loaded: 2, total: 5 })
    FakeRequest.last.onload!()
    await expect(done).resolves.toBe("m1")
    expect(deps.createUpload).toHaveBeenCalledWith({ type: "image/png", size: 5, name: "a.png", width: 4, height: 3 })
    expect(FakeRequest.last.opened).toEqual(["PUT", "https://store/put"])
    expect(FakeRequest.last.headers["content-type"]).toBe("image/png")
    expect(progress).toHaveBeenCalledWith(40)
    expect(deps.completeUpload).toHaveBeenCalledWith("m1")
  })

  it("refuses a disallowed file before asking the server", async () => {
    const deps = api()
    await expect(uploadFile(deps, new File(["x"], "a.svg", { type: "image/svg+xml" }))).rejects.toThrow(/JPEG/)
    expect(deps.createUpload).not.toHaveBeenCalled()
  })

  it("reports a refused or broken upload", async () => {
    for (const fail of [() => { FakeRequest.last.status = 403; FakeRequest.last.onload!() }, () => FakeRequest.last.onerror!()]) {
      FakeRequest.last = undefined as never
      const { done, deps } = start()
      await sent()
      fail()
      await expect(done).rejects.toThrow(/upload/i)
      expect(deps.completeUpload).not.toHaveBeenCalled()
    }
  })

  it("can be cancelled", async () => {
    FakeRequest.last = undefined as never
    const controller = new AbortController()
    const { done } = start(api(), controller.signal)
    await sent()
    controller.abort()
    await expect(done).rejects.toMatchObject({ name: "AbortError" })
  })
})
