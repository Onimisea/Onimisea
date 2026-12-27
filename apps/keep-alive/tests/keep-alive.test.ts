import assert from "node:assert/strict"
import { test } from "node:test"

import worker, { ping } from "../src/index.ts"

const env = {
  SUPABASE_URL: "https://project.supabase.test/",
  SUPABASE_ANON_KEY: "public-key",
}

test("reads the database with the public key", async () => {
  const calls: [string, RequestInit][] = []
  await ping(env, async (url, init) => {
    calls.push([String(url), init!])
    return Response.json("2026-01-01T00:00:00Z")
  })
  assert.equal(calls.length, 1)
  assert.equal(calls[0]![0], "https://project.supabase.test/rest/v1/rpc/ping")
  assert.equal(calls[0]![1].method, "POST")
  assert.equal(new Headers(calls[0]![1].headers).get("apikey"), "public-key")
})

test("fails loudly when the database does not answer", async () => {
  await assert.rejects(
    ping(env, async () => new Response("paused", { status: 540 })),
    /540/
  )
  await assert.rejects(
    ping(env, async () => Promise.reject(new Error("offline"))),
    /offline/
  )
  await assert.rejects(
    ping({ ...env, SUPABASE_URL: "" }, async () => new Response()),
    /SUPABASE_URL/
  )
})

test("runs on the schedule, so a failure marks the run as failed", async () => {
  await assert.rejects(
    Promise.resolve(
      worker.scheduled({}, { SUPABASE_URL: "", SUPABASE_ANON_KEY: "" })
    )
  )
})

test(
  "works against a real database",
  { skip: process.env.API_URL ? false : "no local Supabase" },
  async () => {
    await ping({
      SUPABASE_URL: process.env.API_URL!,
      SUPABASE_ANON_KEY: process.env.ANON_KEY!,
    })
  }
)
