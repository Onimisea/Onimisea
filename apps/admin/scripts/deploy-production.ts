import { execFileSync } from "node:child_process"
import { withDeploymentSecrets } from "./deployment-secrets.ts"

// The worker is built by the preceding npm command. Secrets are passed through
// an ephemeral file, not bundled into the application or printed in build logs.
withDeploymentSecrets(process.env.ADMIN_SECRETS_JSON, (file) => {
  execFileSync("cf", ["deploy", "--prebuilt", "--mode", "production", "--secrets-file", file], { stdio: "inherit" })
})
