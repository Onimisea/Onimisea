import assert from "node:assert/strict"
import { test } from "node:test"

import { passwordProblem, resetOwner } from "../src/owner.ts"

test("a password needs 8 characters with upper and lower case, a number and a symbol", () => {
  assert.equal(passwordProblem("Abcde1!x"), null)
  for (const weak of ["Ab1!xyz", "abcdef1!", "ABCDEF1!", "Abcdefg!", "Abcdefg1", "Abcdef 1", ""])
    assert.match(passwordProblem(weak) ?? "", /at least 8/, weak)
})

const ownerId = "22222222-2222-4222-8222-222222222222"
const otherId = "33333333-3333-4333-8333-333333333333"
const input = {
  url: "https://test-project.supabase.co",
  serviceKey: "test-service-key",
  email: "Owner@example.test",
  password: "New-password-1!",
}

function fakeAdmin(options: { owners?: string[]; ownerReadFails?: boolean; updateFails?: boolean } = {}) {
  const calls: { method: string; path: string; body: unknown }[] = []
  const fetcher: typeof fetch = async (resource, init) => {
    const request = new Request(resource, init)
    const url = new URL(request.url)
    const body = request.method === "PUT" ? await request.json() : null
    calls.push({ method: request.method, path: url.pathname, body })
    if (url.pathname === "/rest/v1/staff") {
      assert.equal(request.method, "GET")
      assert.equal(url.searchParams.get("role"), "eq.owner")
      return Response.json((options.owners ?? [ownerId, otherId]).map((user_id) => ({ user_id })))
    }
    if (url.pathname.startsWith("/auth/v1/admin/users/")) {
      const id = url.pathname.split("/").at(-1)
      const user = { id, email: id === ownerId ? "owner@example.test" : "other@example.test" }
      if (request.method === "GET") {
        if (options.ownerReadFails) return Response.json({ message: "Lookup failed" }, { status: 500 })
        return Response.json(user)
      }
      if (request.method === "PUT") {
        if (options.updateFails) return Response.json({ message: "Update rejected" }, { status: 400 })
        return Response.json(user)
      }
    }
    throw new Error(`Unexpected request: ${request.method} ${url.pathname}`)
  }
  return { calls, fetcher }
}

test("resets only the password of the existing owner matched by email", async () => {
  const { calls, fetcher } = fakeAdmin()
  assert.equal(await resetOwner(input, fetcher), ownerId)
  assert.deepEqual(calls.filter(({ method }) => method !== "GET"), [
    { method: "PUT", path: `/auth/v1/admin/users/${ownerId}`, body: { password: input.password } },
  ])
})

test("refuses to change a user who is not an owner", async () => {
  const { calls, fetcher } = fakeAdmin({ owners: [otherId] })
  await assert.rejects(resetOwner(input, fetcher), /no owner account/i)
  assert.ok(calls.every(({ method }) => method === "GET"))
})

test("refuses an ambiguous owner match before updating any account", async () => {
  const { calls, fetcher } = fakeAdmin({ owners: [ownerId, ownerId] })
  await assert.rejects(resetOwner(input, fetcher), /multiple owner accounts/i)
  assert.ok(calls.every(({ method }) => method === "GET"))
})

test("rejects a weak password before contacting Supabase", async () => {
  const { calls, fetcher } = fakeAdmin()
  await assert.rejects(resetOwner({ ...input, password: "weak" }, fetcher), /at least 8/)
  assert.equal(calls.length, 0)
})

test("does not update any user when an owner lookup fails", async () => {
  const { calls, fetcher } = fakeAdmin({ ownerReadFails: true })
  await assert.rejects(resetOwner(input, fetcher), /Lookup failed/)
  assert.ok(calls.every(({ method }) => method === "GET"))
})

test("reports a rejected password update as an error", async () => {
  const { fetcher } = fakeAdmin({ updateFails: true })
  await assert.rejects(resetOwner(input, fetcher), /Update rejected/)
})
