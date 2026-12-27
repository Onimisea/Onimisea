import assert from "node:assert/strict"
import { test } from "node:test"

import { checkUpload, matchesType, newObjectKey } from "../src/media.ts"

const MB = 1024 * 1024
const bytes = (...values: (number | string)[]) =>
  Uint8Array.from(
    values.flatMap((v) =>
      typeof v === "string" ? [...v].map((c) => c.charCodeAt(0)) : [v]
    )
  )

test("accepts the allowed types up to their limits", () => {
  for (const [mime, size, kind] of [
    ["image/jpeg", 10 * MB, "image"],
    ["image/png", 1, "image"],
    ["image/webp", 1, "image"],
    ["video/mp4", 200 * MB, "video"],
    ["text/vtt", MB, "captions"],
  ] as const) {
    assert.deepEqual(checkUpload(mime, size), { ok: true, kind })
  }
})

test("refuses other types and sizes", () => {
  for (const [mime, size] of [
    ["image/svg+xml", 10],
    ["image/gif", 10],
    ["text/html", 10],
    ["toString", 10],
    ["image/png", 10 * MB + 1],
    ["video/mp4", 200 * MB + 1],
    ["text/vtt", MB + 1],
    ["image/png", 0],
    ["image/png", 1.5],
    ["image/png", Number.NaN],
  ] as const) {
    assert.equal(checkUpload(mime, size).ok, false, `${mime} ${size}`)
  }
})

test("checks the file really is what it claims", () => {
  const samples = {
    "image/jpeg": bytes(0xff, 0xd8, 0xff, 0xe0),
    "image/png": bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a),
    "image/webp": bytes("RIFF", 1, 2, 3, 4, "WEBP"),
    "video/mp4": bytes(0, 0, 0, 0x18, "ftypisom"),
    "text/vtt": bytes("WEBVTT\n"),
  }
  for (const [mime, sample] of Object.entries(samples)) {
    assert.equal(matchesType(mime, sample), true, mime)
    for (const other of Object.keys(samples).filter((key) => key !== mime)) {
      assert.equal(matchesType(other, sample), false, `${mime} as ${other}`)
    }
  }
  assert.equal(matchesType("text/vtt", bytes(0xef, 0xbb, 0xbf, "WEBVTT")), true)
  assert.equal(
    matchesType("video/mp4", bytes(0, 0, 0, 0x18, "ftypavif")),
    false
  )
  assert.equal(matchesType("image/png", bytes("<svg onload=x>")), false)
  assert.equal(matchesType("text/html", bytes("<html>")), false)
})

test("makes an unguessable key with the right extension", () => {
  assert.match(newObjectKey("image/jpeg"), /^[0-9a-f-]{36}\.jpg$/)
  assert.match(newObjectKey("video/mp4"), /^[0-9a-f-]{36}\.mp4$/)
  assert.notEqual(newObjectKey("image/png"), newObjectKey("image/png"))
  assert.throws(() => newObjectKey("image/gif"))
})
