import { bindings, defineConfig, defineWorker, triggers } from "cf/config"

export default defineConfig({
  worker: defineWorker({
    name: "onimisea-keep-alive",
    entrypoint: "./src/index.ts",
    compatibilityDate: "2026-12-01",
    workersDev: false,
    previewUrls: false,
    // Four times a day.
    triggers: [triggers.scheduled({ schedule: "17 */6 * * *" })],
    observability: { enabled: true },
    env: {
      SUPABASE_URL: bindings.secret(),
      SUPABASE_ANON_KEY: bindings.secret(),
    },
  }),
})
