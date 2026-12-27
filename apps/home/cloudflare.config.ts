import { bindings, defineConfig, defineWorker, triggers } from "cf/config"

// Taken from .env on this computer, and from the build variables in Cloudflare.
try {
  process.loadEnvFile(".env")
} catch {
  // No .env file: use whatever the environment already has.
}
const setting = (name: string) => process.env[name] ?? ""

export default defineConfig({
  worker: defineWorker({
    name: "onimisea-marketing",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    workersDev: false,
    previewUrls: false,
    domains: ["onimisea.com", "www.onimisea.com"],
    triggers: [
      triggers.fetch({ pattern: "onimisea.com/*", zone: "onimisea.com" }),
      triggers.fetch({ pattern: "www.onimisea.com/*", zone: "onimisea.com" }),
    ],
    observability: { enabled: true, redactQueryString: true },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      // The blog's database and media address. All three are public values.
      // While empty, /blog shows its static summaries. See ../../supabase/README.md.
      SUPABASE_URL: bindings.text(setting("SUPABASE_URL")),
      SUPABASE_ANON_KEY: bindings.text(setting("SUPABASE_ANON_KEY")),
      MEDIA_URL: bindings.text(setting("MEDIA_URL")),
    },
  }),
})
