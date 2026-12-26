import { bindings, defineConfig, defineWorker, triggers } from "cf/config"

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
    },
  }),
})
