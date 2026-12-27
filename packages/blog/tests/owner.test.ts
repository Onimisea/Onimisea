import assert from "node:assert/strict"
import { test } from "node:test"

import { passwordProblem } from "../src/owner.ts"

test("a password needs 8 characters with upper and lower case, a number and a symbol", () => {
  assert.equal(passwordProblem("Abcde1!x"), null)
  for (const weak of ["Ab1!xyz", "abcdef1!", "ABCDEF1!", "Abcdefg!", "Abcdefg1", "Abcdef 1", ""])
    assert.match(passwordProblem(weak) ?? "", /at least 8/, weak)
})
