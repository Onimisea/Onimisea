import { expect } from "@workspace/blog/client"
import {
  headings,
  publishProblems,
  validateDocument,
  type ContentDocument,
  type ContentNode,
} from "@workspace/blog/content"
import type { MediaKind } from "@workspace/blog/media"

import { HttpError, type Context } from "./http.ts"
import { promote, tidy } from "./media.ts"

async function workingDraft({ db }: Context, id: string) {
  const article = expect<unknown>(
    await db
      .from("articles")
      .select("id, status, slug, publish_at, lock_version, working_revision_id")
      .eq("id", id)
      .maybeSingle()
  ) as {
    id: string
    status: string
    slug: string | null
    publish_at: string | null
    lock_version: number
    working_revision_id: string
  } | null
  if (!article) throw new HttpError(404, "Article not found")
  const revision = expect(
    await db
      .from("article_revisions")
      .select("*")
      .eq("id", article.working_revision_id)
      .single()
  )
  return { article, revision }
}

type Revision = Awaited<ReturnType<typeof workingDraft>>["revision"]

/** Every file the revision uses, with the kinds each use allows. */
function references(document: ContentDocument, revision: Revision) {
  const found = new Map<string, MediaKind[][]>()
  const use = (id: unknown, ...kinds: MediaKind[]) => {
    if (typeof id === "string") found.set(id, [...(found.get(id) ?? []), kinds])
  }
  const visit = (node: ContentNode) => {
    if (node.type === "image") use(node.attrs?.mediaId, "image")
    if (node.type === "video") {
      use(node.attrs?.mediaId, "video")
      use(node.attrs?.posterId, "image")
      use(node.attrs?.captionsId, "captions")
    }
    node.content?.forEach(visit)
  }
  document.content.forEach(visit)
  use(revision.featured_media_id, "image", "video")
  use(revision.featured_poster_id, "image")
  use(revision.featured_captions_id, "captions")
  use(revision.social_media_id, "image")
  return found
}

export async function publishArticle(
  context: Context,
  id: string,
  version: number,
  publishAt?: string
) {
  const { article, revision } = await workingDraft(context, id)
  // Checked before any file is exposed; the database checks again.
  if (article.lock_version !== version) {
    throw new HttpError(409, "This article changed since you opened it")
  }
  if (article.status === "archived")
    throw new HttpError(422, "Restore the article from the archive first")

  const validation = validateDocument(revision.body)
  if (!validation.ok)
    throw new HttpError(422, "The content is not valid", validation.errors)

  const uses = references(validation.document, revision)
  let featuredKind: string | null = null
  if (uses.size) {
    const media = expect(
      await context.db
        .from("media_assets")
        .select("id, kind, status")
        .in("id", [...uses.keys()])
    )
    for (const [mediaId, allowed] of uses) {
      const file = media.find((item) => item.id === mediaId)
      if (!file || file.status !== "ready")
        throw new HttpError(422, "Some media is missing or still uploading")
      if (!allowed.every((kinds) => kinds.includes(file.kind as MediaKind))) {
        throw new HttpError(
          422,
          "A file is used as the wrong type, for example an image in a video block"
        )
      }
    }
    featuredKind = media.find((item) => item.id === revision.featured_media_id)?.kind ?? null
  }

  const problems = publishProblems({
    excerpt: revision.excerpt,
    body: validation.document,
    featured: { kind: featuredKind, alt: revision.featured_alt, transcript: revision.featured_transcript },
  })
  if (problems.length)
    throw new HttpError(422, `Before publishing, add ${problems.join(", ")}`, problems)

  try {
    for (const mediaId of uses.keys()) await promote(context, mediaId)
    const next = expect(
      await context.db.rpc("publish_article", {
        p_article: id,
        p_expected_version: version,
        p_publish_at: publishAt,
      })
    )
    return { version: next, cleanupPending: await tidy(context) }
  } catch (error) {
    // Nothing was published: withdraw whatever was just copied.
    await tidy(context)
    throw error
  }
}

const WITHDRAWALS = {
  unpublish: "unpublish_article",
  archive: "archive_article",
} as const

export async function withdrawArticle(
  context: Context,
  id: string,
  version: number,
  action: unknown
) {
  if (action !== "unpublish" && action !== "archive") {
    throw new HttpError(422, "action must be unpublish or archive")
  }
  const next = expect(
    await context.db.rpc(WITHDRAWALS[action], {
      p_article: id,
      p_expected_version: version,
    })
  )
  return { version: next, cleanupPending: await tidy(context) }
}

/** The exact working draft, with short-lived addresses for its private files. */
export async function previewArticle(context: Context, id: string) {
  const { article, revision } = await workingDraft(context, id)
  const validation = validateDocument(revision.body)
  if (!validation.ok)
    throw new HttpError(422, "The content is not valid", validation.errors)
  const ids = [...references(validation.document, revision).keys()]
  const files = ids.length
    ? expect(
        await context.db
          .from("media_assets")
          .select(
            "id, object_key, kind, mime_type, width, height, duration_seconds"
          )
          .in("id", ids)
          .eq("status", "ready")
      )
    : []
  const media = Object.fromEntries(
    await Promise.all(
      files.map(async (file) => [
        file.id,
        {
          ...file,
          url: await context.storage.signDownload(
            context.privateBucket,
            file.object_key
          ),
        },
      ])
    )
  )
  return { article, revision, headings: headings(validation.document), media }
}
