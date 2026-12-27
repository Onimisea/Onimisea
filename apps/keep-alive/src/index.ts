// Supabase pauses a free project that sees too little activity. This reads it a
// few times a day. A thrown error is recorded as a failed run.

export interface Env {
  SUPABASE_URL: string
  SUPABASE_ANON_KEY: string
}

export async function ping(env: Env, send: typeof fetch = fetch) {
  if (!env.SUPABASE_URL) throw new Error("Missing setting: SUPABASE_URL")
  const response = await send(
    `${env.SUPABASE_URL.replace(/\/+$/, "")}/rest/v1/rpc/ping`,
    {
      method: "POST",
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        "content-type": "application/json",
      },
      body: "{}",
      signal: AbortSignal.timeout(20_000),
    }
  )
  if (!response.ok)
    throw new Error(`The database did not answer: ${response.status}`)
}

const worker = {
  async scheduled(_event: unknown, env: Env) {
    await ping(env)
  },
}

export default worker
