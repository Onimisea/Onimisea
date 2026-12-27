import { bindings, defineConfig, defineWorker, triggers } from "cf/config"

// Secrets are set in Cloudflare, never here. See README.md.
export default defineConfig({
  worker: defineWorker({
    name: "onimisea-admin",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: false,
    previewUrls: false,
    domains: ["admin.onimisea.com"],
    triggers: [
      triggers.fetch({ pattern: "admin.onimisea.com/*", zone: "onimisea.com" }),
    ],
    observability: { enabled: true, redactQueryString: true },
    env: {
      SUPABASE_URL: bindings.secret(),
      SUPABASE_ANON_KEY: bindings.secret(),
      R2_ENDPOINT: bindings.secret(),
      R2_ACCESS_KEY_ID: bindings.secret(),
      R2_SECRET_ACCESS_KEY: bindings.secret(),
      // Both locations stay private. Published copies have a separate prefix
      // and are served only through the public-media endpoint.
      R2_PRIVATE_BUCKET: bindings.text("onimisea-media"),
      R2_PUBLIC_BUCKET: bindings.text("onimisea-media"),
    },
  }),
})
