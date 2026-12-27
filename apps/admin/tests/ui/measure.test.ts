// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { measureFile } from "../../features/media/upload.ts"

const file = (type: string) => new File(["x"], "f", { type })

/** jsdom does not decode media, so the loading events are fired by hand. */
function decode(outcome: (element: HTMLImageElement & HTMLVideoElement) => void) {
  const create = document.createElement.bind(document)
  vi.spyOn(document, "createElement").mockImplementation((tag: string) => {
    const element = create(tag) as HTMLImageElement & HTMLVideoElement
    Object.defineProperties(element, { naturalWidth: { value: 8 }, naturalHeight: { value: 6 }, videoWidth: { value: 16 }, videoHeight: { value: 9 }, duration: { value: 3 } })
    Object.defineProperty(element, "src", { set: () => queueMicrotask(() => outcome(element)) })
    return element
  })
}

describe("measuring a file before upload", () => {
  const revoke = vi.fn()
  beforeEach(() => {
    Object.assign(URL, { createObjectURL: () => "blob:x", revokeObjectURL: revoke })
  })
  afterEach(() => vi.restoreAllMocks())

  it("reads an image's size", async () => {
    decode((element) => element.onload!(new Event("load")))
    await expect(measureFile(file("image/png"))).resolves.toEqual({ width: 8, height: 6 })
    expect(revoke).toHaveBeenCalledWith("blob:x")
  })

  it("reads a video's size and length", async () => {
    decode((element) => element.onloadedmetadata!(new Event("loadedmetadata")))
    await expect(measureFile(file("video/mp4"))).resolves.toEqual({ width: 16, height: 9, durationSeconds: 3 })
  })

  it("carries on when a file cannot be read, or has no size", async () => {
    decode((element) => element.onerror!(new Event("error")))
    await expect(measureFile(file("image/png"))).resolves.toEqual({})
    await expect(measureFile(file("text/vtt"))).resolves.toEqual({})
  })
})
