import { describe, expect, it } from "vitest"

import { featuredDocument } from "../src/components/article-content.tsx"

const media = { p: { url: "/p.png", kind: "image" as const }, v: { url: "/v.mp4", kind: "video" as const } }

describe("featured media", () => {
  it("becomes the first thing shown, as an image or a video", () => {
    expect(featuredDocument(media, { mediaId: "p", alt: "Me" })?.content[0]).toMatchObject({ type: "image", attrs: { mediaId: "p", alt: "Me" } })
    expect(featuredDocument(media, { mediaId: "v", posterId: "p", transcript: "Hi" })?.content[0]).toMatchObject({ type: "video", attrs: { mediaId: "v", posterId: "p", transcript: "Hi" } })
  })

  it("is nothing when there is none", () => {
    expect(featuredDocument(media, { mediaId: null })).toBeNull()
    expect(featuredDocument(media, { mediaId: "gone" })).toBeNull()
  })
})
