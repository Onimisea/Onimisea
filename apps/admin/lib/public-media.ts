import { checkUpload } from "@workspace/blog/media"

// Matches the database constraint; prefixes and arbitrary paths are never accepted.
const OBJECT_KEY = /^[a-z0-9-]+\.(jpg|png|webp|mp4|vtt)$/

type Dependencies = {
  lookup: (key: string) => Promise<{ mime_type: string } | null>
  read: (key: string, method: "GET" | "HEAD", range?: string) => Promise<Response>
}

/** The lookup must use the anonymous client, never a staff or service-role token. */
export async function servePublicMedia(request: Request, key: string, deps: Dependencies) {
  const headers = new Headers({
    "cache-control": "no-store",
    "access-control-allow-origin": "*",
    "access-control-expose-headers": "accept-ranges, content-range, content-length",
    "x-content-type-options": "nosniff",
  })
  const empty = (status: number) => new Response(null, { status, headers })
  if (!OBJECT_KEY.test(key)) return empty(404)
  try {
    const media = await deps.lookup(key)
    if (!media || !checkUpload(media.mime_type, 1).ok) return empty(404)
    const method = request.method === "HEAD" ? "HEAD" : "GET"
    const range = request.headers.get("range") ?? undefined
    const upstream = await deps.read(key, method, range)
    if (upstream.status === 404) return empty(404)
    if (upstream.status === 416) {
      const contentRange = upstream.headers.get("content-range")
      if (contentRange) headers.set("content-range", contentRange)
      return empty(416)
    }
    if (!upstream.ok) return empty(503)
    // The validated database MIME type, not arbitrary upstream metadata.
    headers.set("content-type", media.mime_type)
    for (const name of ["content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name)
      if (value) headers.set(name, value)
    }
    return new Response(method === "HEAD" ? null : upstream.body, { status: upstream.status, headers })
  } catch {
    return empty(503)
  }
}
