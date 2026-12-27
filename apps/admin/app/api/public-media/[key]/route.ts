import { createPublicClient, expect } from "@workspace/blog/client"
import { createStorage, publishedObjectKey } from "@workspace/blog/storage"
import { env } from "../../../../lib/env.ts"
import { servePublicMedia } from "../../../../lib/public-media.ts"

type Params = { params: Promise<{ key: string }> }

export async function GET(request: Request, { params }: Params) {
  const { key } = await params
  // Access is checked for every request against the visitor's RLS policies.
  // The caller's credentials are deliberately ignored.
  const settings = env()
  const db = createPublicClient(settings.supabaseUrl, settings.supabaseAnonKey)
  const storage = createStorage(settings.storage)
  return servePublicMedia(request, key, {
    lookup: async (objectKey) => expect(await db.from("media_assets").select("mime_type").eq("object_key", objectKey).maybeSingle()),
    read: (objectKey, method, range) => storage.readObject(
      settings.publicBucket,
      publishedObjectKey(settings.privateBucket, settings.publicBucket, objectKey),
      method,
      range,
    ),
  })
}

export const HEAD = GET
