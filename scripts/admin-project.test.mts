import assert from "node:assert/strict"
import { test } from "node:test"

import { liveProject } from "./admin-project.mts"

const productionURL = "https://eatxwlfjqcumefeseywe.supabase.co"
const serviceKey =
  "eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoic2VydmljZV9yb2xlIn0.signature"
const secretKey = "sb_secret_example_only_not_a_real_key"

test("loads production credentials from the authenticated CLI, not user prompts or the local link", () => {
  const project = liveProject((args) => {
    assert.deepEqual(args, [
      "projects",
      "api-keys",
      "--project-ref",
      "eatxwlfjqcumefeseywe",
      "--reveal",
      "--output",
      "json",
    ])
    return JSON.stringify([
      { name: "anon", api_key: "public-key" },
      { name: "service_role", api_key: serviceKey },
    ])
  })
  assert.deepEqual(project, { url: productionURL, serviceKey })
})

test("supports a revealed secret key when the legacy service-role key is unavailable", () => {
  assert.deepEqual(
    liveProject(() =>
      JSON.stringify([
        { name: "service_role", api_key: null },
        { name: "default", api_key: secretKey },
      ])
    ),
    { url: productionURL, serviceKey: secretKey }
  )
})

test("never uses a public or masked key", () => {
  assert.throws(
    () =>
      liveProject(() =>
        JSON.stringify([
          { name: "anon", api_key: serviceKey },
          { name: "default", api_key: "sb_publishable_example" },
          { name: "service_role", api_key: "********" },
          { name: "default", api_key: "sb_secret_..." },
        ])
      ),
    /No usable privileged API key/
  )
})

test("does not expose secrets from a CLI exception or invalid JSON", () => {
  assert.throws(
    () =>
      liveProject(() => {
        throw new Error(secretKey)
      }),
    (error: Error) => {
      assert.match(error.message, /npx supabase login/)
      assert.ok(!error.message.includes(secretKey))
      return true
    }
  )
  assert.throws(
    () => liveProject(() => secretKey),
    (error: Error) => {
      assert.match(error.message, /Unexpected response/)
      assert.ok(!error.message.includes(secretKey))
      return true
    }
  )
})
