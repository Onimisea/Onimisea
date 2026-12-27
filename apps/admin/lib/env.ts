/** Server settings. The R2 keys must never reach the browser. */
export function env() {
  const read = (name: string) => {
    const value = process.env[name]
    if (!value) throw new Error(`Missing setting: ${name}`)
    return value
  }
  return {
    supabaseUrl: read("SUPABASE_URL"),
    supabaseAnonKey: read("SUPABASE_ANON_KEY"),
    storage: {
      endpoint: read("R2_ENDPOINT"),
      accessKeyId: read("R2_ACCESS_KEY_ID"),
      secretAccessKey: read("R2_SECRET_ACCESS_KEY"),
      region: process.env.R2_REGION,
    },
    privateBucket: read("R2_PRIVATE_BUCKET"),
    publicBucket: read("R2_PUBLIC_BUCKET"),
  }
}
