import assert from "node:assert/strict"
import { test } from "node:test"
import { existsSync, readFileSync, statSync } from "node:fs"
import { withDeploymentSecrets } from "../scripts/deployment-secrets.ts"

const values = {
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_example",
  R2_ENDPOINT: "https://example.r2.cloudflarestorage.com",
  R2_ACCESS_KEY_ID: "example-access",
  R2_SECRET_ACCESS_KEY: "example-secret",
}

test("isolates the five CI secrets in a restricted file and removes it afterwards", () => {
  let file = ""
  withDeploymentSecrets(JSON.stringify({...values, SUPABASE_SERVICE_ROLE_KEY: "never-upload"}), (path) => {
    file = path
    assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), values)
    assert.equal(statSync(path).mode & 0o777, 0o600)
  })
  assert.ok(file)
  assert.equal(existsSync(file), false)
})

test("refuses missing or malformed build secrets before invoking any deployment", () => {
  for (const input of [undefined, "not-json", "null", JSON.stringify({...values, R2_SECRET_ACCESS_KEY: ""})]) {
    assert.throws(() => withDeploymentSecrets(input, () => assert.fail("Called deployment")), /ADMIN_SECRETS_JSON/)
  }
})

test("cleans up even if deployment fails", () => {
  let file = ""
  assert.throws(() => withDeploymentSecrets(JSON.stringify(values), (path) => {
    file = path
    throw new Error("deployment failed")
  }), /deployment failed/)
  assert.equal(existsSync(file), false)
})
