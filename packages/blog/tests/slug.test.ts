import assert from "node:assert/strict"
import { test } from "node:test"

import { isSlug, slugify } from "../src/slug.ts"

test("makes an address from a title", () => {
  assert.equal(slugify("  Hello, World! "), "hello-world")
  assert.equal(slugify("Café déjà vu"), "cafe-deja-vu")
  assert.equal(slugify("What's new in 2027?"), "whats-new-in-2027")
  assert.equal(slugify("???"), "")
  const long = slugify("word ".repeat(40))
  assert.ok(long.length <= 80 && isSlug(long))
})

test("recognises valid addresses only", () => {
  assert.equal(isSlug("a-b-2"), true)
  for (const value of [
    "",
    "A",
    "a--b",
    "-a",
    "a-",
    "a b",
    "../a",
    "a".repeat(81),
  ]) {
    assert.equal(isSlug(value), false, value)
  }
})
