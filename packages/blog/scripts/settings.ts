import { createStorage } from "../src/storage.ts"

export function setting(name: string) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing setting: ${name}`)
  return value
}

export const storageFromEnv = () =>
  createStorage({
    endpoint: setting("R2_ENDPOINT"),
    accessKeyId: setting("R2_ACCESS_KEY_ID"),
    secretAccessKey: setting("R2_SECRET_ACCESS_KEY"),
    region: process.env.R2_REGION,
  })
