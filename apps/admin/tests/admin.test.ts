// The admin handlers against the local Supabase stack and its S3 endpoint.
// Run with: npm run test:local
import assert from "node:assert/strict"
import { before, describe, test } from "node:test"

import {
  expect,
  createPublicClient,
  type BlogClient,
} from "@workspace/blog/client"
import { createStorage } from "@workspace/blog/storage"

import { POST as createUpload } from "../app/api/media/route.ts"
import { DELETE as deleteMedia } from "../app/api/media/[id]/route.ts"
import { POST as completeUpload } from "../app/api/media/[id]/complete/route.ts"
import { POST as promoteMedia } from "../app/api/media/[id]/promote/route.ts"
import { GET as mediaUrl } from "../app/api/media/[id]/url/route.ts"
import { GET as preview } from "../app/api/articles/[id]/preview/route.ts"
import { POST as publish } from "../app/api/articles/[id]/publish/route.ts"
import { POST as withdraw } from "../app/api/articles/[id]/withdraw/route.ts"
import { POST as cleanup } from "../app/api/media/cleanup/route.ts"

const url = process.env.API_URL
const run = crypto.randomUUID().slice(0, 8)
const password = "Local-test-password-1"

Object.assign(process.env, {
  SUPABASE_URL: url,
  SUPABASE_ANON_KEY: process.env.ANON_KEY,
  R2_ENDPOINT: process.env.STORAGE_S3_URL,
  R2_ACCESS_KEY_ID: process.env.S3_PROTOCOL_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY: process.env.S3_PROTOCOL_ACCESS_KEY_SECRET,
  R2_REGION: process.env.S3_PROTOCOL_REGION,
  R2_PRIVATE_BUCKET: "test-private",
  R2_PUBLIC_BUCKET: "test-public",
})

const png = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4, 5, 6, 7, 8, 9,
])

describe(
  "admin handlers",
  { skip: url ? false : "the local Supabase stack is not configured" },
  () => {
    let owner: BlogClient
    let token = ""
    let strangerToken = ""
    const storage = url
      ? createStorage({
          endpoint: process.env.R2_ENDPOINT!,
          accessKeyId: process.env.R2_ACCESS_KEY_ID!,
          secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
          region: process.env.R2_REGION,
        })
      : (undefined as never)

    before(async () => {
      const { createClient } = await import("@supabase/supabase-js")
      const { createOwner } = await import("@workspace/blog/owner")
      const { createUserClient } = await import("@workspace/blog/client")
      const serviceKey = process.env.SERVICE_ROLE_KEY!
      const signIn = async (email: string) => {
        const { data, error } = await createPublicClient(
          url!,
          process.env.ANON_KEY!
        ).auth.signInWithPassword({ email, password })
        if (error) throw error
        return data.session.access_token
      }
      await createOwner({
        url: url!,
        serviceKey,
        email: `admin-${run}@example.test`,
        password,
      })
      token = await signIn(`admin-${run}@example.test`)
      owner = createUserClient(url!, process.env.ANON_KEY!, token)
      const service = createClient(url!, serviceKey, {
        auth: { persistSession: false },
      })
      await service.auth.admin.createUser({
        email: `stranger-${run}@example.test`,
        password,
        email_confirm: true,
      })
      strangerToken = await signIn(`stranger-${run}@example.test`)
      await storage.createBucket("test-private")
      await storage.createBucket("test-public")
    })

    const request = (body?: unknown, bearer: string | null = token) =>
      new Request("http://admin.test/api", {
        method: "POST",
        headers: bearer ? { authorization: `Bearer ${bearer}` } : {},
        body:
          body === undefined
            ? undefined
            : typeof body === "string"
              ? body
              : JSON.stringify(body),
      })
    const at = (id: string) => ({ params: Promise.resolve({ id }) })

    async function upload(bytes = png, type = "image/png") {
      const response = await createUpload(
        request({
          type,
          size: bytes.length,
          name: "a.png",
          width: 2,
          height: 2,
        })
      )
      assert.equal(response.status, 201)
      const created = (await response.json()) as {
        id: string
        uploadUrl: string
        headers: Record<string, string>
      }
      const put = await fetch(created.uploadUrl, {
        method: "PUT",
        headers: created.headers,
        body: bytes as BodyInit,
      })
      assert.equal(put.ok, true)
      return created
    }
    async function readyMedia() {
      const { id } = await upload()
      assert.equal((await completeUpload(request(), at(id))).status, 200)
      return id
    }
    const asset = async (id: string) =>
      expect(
        await owner.from("media_assets").select("*").eq("id", id).maybeSingle()
      )
    const inPublic = async (id: string) =>
      (await storage.head("test-public", (await asset(id))!.object_key)) !==
      null

    async function draft(slug: string, mediaId?: string) {
      const id = expect(
        await owner.rpc("create_article", { p_title: slug, })
      ) as string
      const content = mediaId
        ? [{ type: "image", attrs: { id: "b1", mediaId, alt: "x" } }]
        : [
            {
              type: "paragraph",
              attrs: { id: "b1" },
              content: [{ type: "text", text: "x" }],
            },
          ]
      const version = expect(
        await owner.rpc("save_revision", {
          p_article: id,
          p_expected_version: 1,
          p_changes: { slug: `${slug}-${run}`, excerpt: "About", body: { type: "doc", content } },
        })
      ) as number
      return { id, version }
    }
    const save = async (
      id: string,
      version: number,
      changes: Record<string, never> | object
    ) =>
      expect(
        await owner.rpc("save_revision", {
          p_article: id,
          p_expected_version: version,
          p_changes: changes as never,
        })
      ) as number

    test("turns away anyone who is not the editor", async () => {
      for (const [bearer, status] of [
        [null, 401],
        ["not-a-token", 401],
        [process.env.ANON_KEY!, 403],
        [strangerToken, 403],
      ] as const) {
        const response = await createUpload(
          request({ type: "image/png", size: 1 }, bearer)
        )
        assert.equal(response.status, status, String(bearer).slice(0, 12))
        assert.equal(
          (
            await publish(
              request({ expectedVersion: 1 }, bearer),
              at(crypto.randomUUID())
            )
          ).status,
          status
        )
        assert.equal(
          (
            await deleteMedia(
              request(undefined, bearer),
              at(crypto.randomUUID())
            )
          ).status,
          status
        )
      }
    })

    test("refuses bad requests", async () => {
      for (const body of [
        "{",
        "[]",
        { type: "image/gif", size: 1 },
        { type: "image/png", size: 99_000_000 },
        { type: "image/png" },
      ]) {
        assert.equal(
          (await createUpload(request(body))).status,
          422,
          JSON.stringify(body)
        )
      }
      assert.equal((await completeUpload(request(), at("nope"))).status, 422)
      assert.equal(
        (await completeUpload(request(), at(crypto.randomUUID()))).status,
        404
      )
      assert.equal(
        (await publish(request({}), at(crypto.randomUUID()))).status,
        422
      )
      assert.equal(
        (
          await publish(
            request({ expectedVersion: 1 }),
            at(crypto.randomUUID())
          )
        ).status,
        404
      )
      assert.equal(
        (
          await withdraw(
            request({ expectedVersion: 1, action: "delete" }),
            at(crypto.randomUUID())
          )
        ).status,
        422
      )
    })

    test("accepts an upload only once the file checks out", async () => {
      const created = await upload()
      assert.equal((await asset(created.id))!.status, "pending")
      assert.equal(
        (await completeUpload(request(), at(created.id))).status,
        200
      )
      assert.equal(
        (await completeUpload(request(), at(created.id))).status,
        200,
        "safe to repeat"
      )
      assert.equal((await asset(created.id))!.status, "ready")
      assert.equal(await inPublic(created.id), false, "drafts stay private")

      const { url: signed } = (await (
        await mediaUrl(request(), at(created.id))
      ).json()) as { url: string }
      assert.equal((await fetch(signed)).status, 200)
    })

    test("removes a file that is not what it claims, and waits for a missing one", async () => {
      const fake = await upload(
        new TextEncoder().encode("<svg onload=alert(1)>"),
        "image/png"
      )
      assert.equal((await completeUpload(request(), at(fake.id))).status, 422)
      assert.equal(await asset(fake.id), null)

      const response = await createUpload(
        request({ type: "image/png", size: 5 })
      )
      const { id } = (await response.json()) as { id: string }
      assert.equal((await completeUpload(request(), at(id))).status, 409)
      assert.equal((await mediaUrl(request(), at(id))).status, 409)
    })

    test("publishes media with the article and withdraws it afterwards", async () => {
      const image = await readyMedia()
      const article = await draft("with-image", image)

      assert.equal(
        (await publish(request({ expectedVersion: 99 }), at(article.id)))
          .status,
        409
      )
      assert.equal(
        await inPublic(image),
        false,
        "a refused publish exposes nothing"
      )

      const response = await publish(
        request({ expectedVersion: article.version }),
        at(article.id)
      )
      assert.equal(response.status, 200)
      const { version } = (await response.json()) as { version: number }
      assert.equal(await inPublic(image), true)
      assert.ok((await asset(image))!.public_at)

      const gone = await withdraw(
        request({ expectedVersion: version, action: "unpublish" }),
        at(article.id)
      )
      assert.equal(gone.status, 200)
      assert.equal(await inPublic(image), false)
      assert.equal((await asset(image))!.public_at, null)
    })

    test("removes replaced media when a live article is updated", async () => {
      const [before, after] = [await readyMedia(), await readyMedia()]
      const article = await draft("replaced", before)
      const first = await publish(
        request({ expectedVersion: article.version }),
        at(article.id)
      )
      let { version } = (await first.json()) as { version: number }
      version = await save(article.id, version, {
        body: {
          type: "doc",
          content: [
            { type: "image", attrs: { id: "b1", mediaId: after, alt: "y" } },
          ],
        },
      })
      assert.equal(
        await inPublic(before),
        true,
        "the draft does not affect what is live"
      )
      assert.equal(
        (await publish(request({ expectedVersion: version }), at(article.id)))
          .status,
        200
      )
      assert.equal(await inPublic(after), true)
      assert.equal(await inPublic(before), false)
    })

    test("schedules, keeping the media ready", async () => {
      const image = await readyMedia()
      const article = await draft("later", image)
      const publishAt = new Date(Date.now() + 86_400_000).toISOString()
      assert.equal(
        (
          await publish(
            request({ expectedVersion: article.version, publishAt }),
            at(article.id)
          )
        ).status,
        200
      )
      assert.equal(await inPublic(image), true)
      assert.equal((await cleanup(request())).status, 200)
      assert.equal(await inPublic(image), true)
    })

    test("refuses to publish invalid content or media used as the wrong kind", async () => {
      const image = await readyMedia()
      const article = await draft("wrong-kind")
      let version = await save(article.id, article.version, {
        body: {
          type: "doc",
          content: [{ type: "video", attrs: { id: "v", mediaId: image } }],
        },
      })
      let response = await publish(
        request({ expectedVersion: version }),
        at(article.id)
      )
      assert.equal(response.status, 422)
      assert.equal(await inPublic(image), false)

      version = await save(article.id, version, {
        body: { type: "doc", content: [{ type: "image", attrs: { id: "i" } }] },
      })
      response = await publish(
        request({ expectedVersion: version }),
        at(article.id)
      )
      assert.equal(response.status, 422)
      assert.match(
        ((await response.json()) as { details: string[] }).details.join(),
        /mediaId/
      )

      const pending = (await (
        await createUpload(request({ type: "image/png", size: 5 }))
      ).json()) as { id: string }
      version = await save(article.id, version, {
        body: {
          type: "doc",
          content: [
            { type: "image", attrs: { id: "i", mediaId: pending.id, alt: "" } },
          ],
        },
      })
      assert.equal(
        (await publish(request({ expectedVersion: version }), at(article.id)))
          .status,
        422
      )
    })

    test("asks for what search engines and screen readers need", async () => {
      const image = await readyMedia()
      const article = await draft("bare")
      const version = await save(article.id, article.version, {
        excerpt: "",
        body: { type: "doc", content: [{ type: "image", attrs: { id: "i", mediaId: image, alt: "" } }] },
      })
      const response = await publish(request({ expectedVersion: version }), at(article.id))
      assert.equal(response.status, 422)
      assert.match(((await response.json()) as { error: string }).error, /a summary, a description for every image/)
      assert.equal(await inPublic(image), false)
    })

    test("withdraws the copies again when the database refuses to publish", async () => {
      const image = await readyMedia()
      const article = await draft("refused", image)
      const publishAt = "2001-01-01T00:00:00Z"
      assert.equal(
        (
          await publish(
            request({ expectedVersion: article.version, publishAt }),
            at(article.id)
          )
        ).status,
        422
      )
      assert.equal(await inPublic(image), false)
    })

    test("previews the working draft with private media addresses", async () => {
      const image = await readyMedia()
      const article = await draft("preview", image)
      const response = await preview(request(), at(article.id))
      assert.equal(response.status, 200)
      assert.equal(response.headers.get("cache-control"), "private, no-store")
      const data = (await response.json()) as {
        revision: { title: string }
        media: Record<string, { url: string }>
      }
      assert.equal(data.revision.title, "preview")
      assert.equal((await fetch(data.media[image]!.url)).status, 200)
      assert.equal(
        (await preview(request(), at(crypto.randomUUID()))).status,
        404
      )
    })

    test("clears abandoned uploads, but not one a draft still points to", async () => {
      const old = async () =>
        expect(
          await owner
            .from("media_assets")
            .insert({
              object_key: `${crypto.randomUUID()}.png`,
              kind: "image",
              mime_type: "image/png",
              byte_size: 5,
              created_at: "2001-01-01T00:00:00Z",
            })
            .select("id")
            .single()
        ).id
      const [referenced, abandoned] = [await old(), await old()]
      await draft("half-done", referenced)
      assert.equal((await cleanup(request())).status, 200)
      assert.equal(await asset(abandoned), null)
      assert.ok(await asset(referenced))
    })

    test("deletes only media that nothing uses", async () => {
      const used = await readyMedia()
      await draft("uses", used)
      assert.equal((await deleteMedia(request(), at(used))).status, 409)
      assert.ok(await asset(used))

      const spare = await readyMedia()
      assert.equal((await promoteMedia(request(), at(spare))).status, 200)
      const key = (await asset(spare))!.object_key
      assert.equal((await deleteMedia(request(), at(spare))).status, 200)
      assert.equal(await asset(spare), null)
      assert.equal(await storage.head("test-private", key), null)
      assert.equal(await storage.head("test-public", key), null)
      assert.equal((await deleteMedia(request(), at(spare))).status, 404)
    })
  }
)
