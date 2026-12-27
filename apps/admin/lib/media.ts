// Files move: browser → private originals → isolated published copies.

import { DatabaseError, expect } from "@workspace/blog/client"
import type { Database } from "@workspace/blog/database.types"
import { publishedObjectKey } from "@workspace/blog/storage"
import {
  checkUpload,
  matchesType,
  newObjectKey,
  SIGNATURE_BYTES,
} from "@workspace/blog/media"

import { HttpError, type Context } from "./http.ts"

const ABANDONED_AFTER_MS = 24 * 60 * 60 * 1000

type Media = Database["public"]["Tables"]["media_assets"]["Row"]

export async function findMedia({ db }: Context, id: string): Promise<Media> {
  const media = expect<Media | null>(
    await db.from("media_assets").select("*").eq("id", id).maybeSingle()
  ) as Media | null
  if (!media) throw new HttpError(404, "File not found")
  return media
}

const positive = (value: unknown, integer = true) =>
  typeof value === "number" &&
  value > 0 &&
  (!integer || Number.isInteger(value))
    ? value
    : null

export async function createUpload(
  context: Context,
  body: Record<string, unknown>
) {
  const { type, size, name, width, height, durationSeconds } = body
  if (typeof type !== "string" || typeof size !== "number") {
    throw new HttpError(422, "type and size are required")
  }
  const check = checkUpload(type, size)
  if (!check.ok) throw new HttpError(422, check.error)

  const media = expect(
    await context.db
      .from("media_assets")
      .insert({
        object_key: newObjectKey(type),
        kind: check.kind,
        mime_type: type,
        byte_size: size,
        original_name: typeof name === "string" ? name.slice(0, 200) : null,
        width: positive(width),
        height: positive(height),
        duration_seconds: positive(durationSeconds, false),
      })
      .select("id, object_key")
      .single()
  )
  return {
    id: media.id,
    uploadUrl: await context.storage.signUpload(
      context.privateBucket,
      media.object_key,
      { type, size }
    ),
    headers: { "content-type": type },
  }
}

/** Whether the stored file has the declared size and really is that type. */
async function isAsDeclared(
  context: Context,
  media: { object_key: string; mime_type: string; byte_size: number }
) {
  const stored = await context.storage.head(
    context.privateBucket,
    media.object_key
  )
  if (!stored) throw new HttpError(409, "The file has not been uploaded")
  if (stored.size !== media.byte_size || stored.type !== media.mime_type)
    return false
  const start = await context.storage.readStart(
    context.privateBucket,
    media.object_key,
    SIGNATURE_BYTES
  )
  return matchesType(media.mime_type, start)
}

export async function completeUpload(context: Context, id: string) {
  const media = await findMedia(context, id)
  if (media.status === "ready") return { id, status: "ready" }
  if (!(await isAsDeclared(context, media))) {
    expect(await context.db.from("media_assets").delete().eq("id", id))
    await context.storage.remove(context.privateBucket, media.object_key)
    throw new HttpError(422, "That file is not the type it claims to be")
  }
  expect(
    await context.db
      .from("media_assets")
      .update({ status: "ready" })
      .eq("id", id)
  )
  return { id, status: "ready" }
}

export async function privateUrl(context: Context, id: string) {
  const media = await findMedia(context, id)
  if (media.status !== "ready")
    throw new HttpError(409, "The upload is not complete")
  return {
    url: await context.storage.signDownload(
      context.privateBucket,
      media.object_key
    ),
  }
}

/** Copies one approved file to the published location. Safe to repeat. */
export async function promote(context: Context, id: string) {
  const media = await findMedia(context, id)
  if (media.status !== "ready")
    throw new HttpError(422, "Some media has not finished uploading")
  // Checked again: the upload address may have been reused after verification.
  if (!(await isAsDeclared(context, media))) {
    throw new HttpError(
      422,
      "A file changed after it was uploaded. Upload it again"
    )
  }
  await context.storage.copy(
    context.privateBucket,
    context.publicBucket,
    media.object_key,
    publishedObjectKey(context.privateBucket, context.publicBucket, media.object_key)
  )
  expect(
    await context.db
      .from("media_assets")
      .update({ public_at: new Date().toISOString() })
      .eq("id", id)
  )
  return { id }
}

/** Uploads never completed. One a draft still points to is kept. */
async function removeAbandonedUploads({ db, storage, privateBucket }: Context) {
  const stale = expect(
    await db
      .from("media_assets")
      .select("id, object_key")
      .eq("status", "pending")
      .lt("created_at", new Date(Date.now() - ABANDONED_AFTER_MS).toISOString())
  )
  let removed = 0
  for (const media of stale) {
    const { error } = await db.from("media_assets").delete().eq("id", media.id)
    if (error?.code === "23503") continue
    if (error) throw new DatabaseError(error)
    await storage.remove(privateBucket, media.object_key)
    removed++
  }
  return removed
}

/** Removes public copies that nothing live or scheduled uses, and abandoned uploads. */
export async function cleanup(context: Context) {
  const orphans = expect(await context.db.rpc("orphaned_public_media"))
  for (const orphan of orphans) {
    // Object first: if the update fails, the next run finds it again.
    await context.storage.remove(context.publicBucket, publishedObjectKey(context.privateBucket, context.publicBucket, orphan.object_key))
    expect(
      await context.db
        .from("media_assets")
        .update({ public_at: null })
        .eq("id", orphan.id)
    )
  }
  return {
    withdrawn: orphans.length,
    abandoned: await removeAbandonedUploads(context),
  }
}

/** Cleanup after a change that already succeeded: report failure, don't undo. */
export async function tidy(context: Context) {
  try {
    await cleanup(context)
    return false
  } catch (error) {
    console.error(error)
    return true
  }
}

export async function deleteMedia(context: Context, id: string) {
  const media = await findMedia(context, id)
  // The record goes first: the database refuses while anything refers to it.
  expect(await context.db.from("media_assets").delete().eq("id", id))
  await context.storage.remove(context.publicBucket, publishedObjectKey(context.privateBucket, context.publicBucket, media.object_key))
  await context.storage.remove(context.privateBucket, media.object_key)
  return { id }
}
