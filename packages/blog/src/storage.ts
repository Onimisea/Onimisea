// The S3 operations used with Cloudflare R2. Path-style addresses.

import { AwsClient } from "aws4fetch"

export interface StorageConfig {
  /** For R2: https://<account id>.r2.cloudflarestorage.com */
  endpoint: string
  accessKeyId: string
  secretAccessKey: string
  region?: string
}

export interface StoredObject {
  key: string
  size: number
  etag: string
}

export type Storage = ReturnType<typeof createStorage>

/** One private R2 bucket can hold originals and isolated published copies. */
export const PUBLISHED_PREFIX = "published/"
export function publishedObjectKey(privateBucket: string, publicBucket: string, key: string) {
  return privateBucket === publicBucket ? `${PUBLISHED_PREFIX}${key}` : key
}

const UPLOAD_SECONDS = 15 * 60
const DOWNLOAD_SECONDS = 60 * 60

const decodeXml = (value: string) =>
  value.replace(
    /&(amp|lt|gt|quot|apos|#39|#34);/g,
    (_, name: string) =>
      ({
        amp: "&",
        lt: "<",
        gt: ">",
        quot: '"',
        apos: "'",
        "#39": "'",
        "#34": '"',
      })[name]!
  )
const tag = (xml: string, name: string) =>
  decodeXml(new RegExp(`<${name}>([^<]*)</${name}>`).exec(xml)?.[1] ?? "")

export function createStorage(config: StorageConfig) {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: config.region ?? "auto",
  })
  const base = config.endpoint.replace(/\/+$/, "")
  const address = (bucket: string, key = "") =>
    `${base}/${bucket}${key && "/" + key.split("/").map(encodeURIComponent).join("/")}`

  async function send(
    url: string,
    init: RequestInit = {},
    allow: number[] = []
  ) {
    const response = await client.fetch(url, init)
    if (!response.ok && !allow.includes(response.status)) {
      throw new Error(
        `Storage ${init.method ?? "GET"} failed with ${response.status}`
      )
    }
    return response
  }

  async function sign(
    url: string,
    seconds: number,
    init: RequestInit & { allHeaders?: boolean }
  ) {
    const signed = new URL(url)
    signed.searchParams.set("X-Amz-Expires", String(seconds))
    const { allHeaders, ...request } = init
    const result = await client.sign(signed.href, {
      ...request,
      aws: { signQuery: true, allHeaders },
    })
    return result.url
  }

  return {
    /** An upload address bound to one key, content type and size. */
    signUpload: (
      bucket: string,
      key: string,
      file: { type: string; size: number }
    ) =>
      sign(address(bucket, key), UPLOAD_SECONDS, {
        method: "PUT",
        headers: {
          "content-type": file.type,
          "content-length": String(file.size),
        },
        allHeaders: true,
      }),

    signDownload: (bucket: string, key: string) =>
      sign(address(bucket, key), DOWNLOAD_SECONDS, { method: "GET" }),

    /** Stream an object without disclosing a signed storage URL or credentials. */
    readObject(bucket: string, key: string, method: "GET" | "HEAD", range?: string) {
      return send(address(bucket, key), {
        method,
        headers: range ? { range } : undefined,
        cache: "no-store",
      }, [404, 416])
    },

    async head(bucket: string, key: string) {
      const response = await send(
        address(bucket, key),
        { method: "HEAD" },
        [404]
      )
      if (response.status === 404) return null
      return {
        size: Number(response.headers.get("content-length")),
        type: response.headers.get("content-type") ?? "",
      }
    },

    async readStart(bucket: string, key: string, bytes: number) {
      const response = await send(address(bucket, key), {
        headers: { range: `bytes=0-${bytes - 1}` },
      })
      return new Uint8Array(await response.arrayBuffer()).subarray(0, bytes)
    },

    async get(bucket: string, key: string) {
      return new Uint8Array(
        await (await send(address(bucket, key))).arrayBuffer()
      )
    },

    async put(bucket: string, key: string, body: Uint8Array, type: string) {
      await send(address(bucket, key), {
        method: "PUT",
        headers: { "content-type": type },
        body: body as BodyInit,
      })
    },

    /** Server-side copy, keeping the key. Safe to repeat. */
    async copy(from: string, to: string, key: string, toKey = key) {
      const response = await send(address(to, toKey), {
        method: "PUT",
        headers: {
          "x-amz-copy-source": `/${from}/${key.split("/").map(encodeURIComponent).join("/")}`,
        },
      })
      // A copy can fail after the 200 status has been sent.
      if ((await response.text()).includes("<Error>"))
        throw new Error("Storage copy failed")
    },

    async remove(bucket: string, key: string) {
      await send(address(bucket, key), { method: "DELETE" }, [404])
    },

    async list(bucket: string, prefix = ""): Promise<StoredObject[]> {
      const objects: StoredObject[] = []
      let token = ""
      do {
        const url = new URL(address(bucket))
        url.searchParams.set("list-type", "2")
        url.searchParams.set("prefix", prefix)
        if (token) url.searchParams.set("continuation-token", token)
        const xml = await (await send(url.href)).text()
        for (const [, entry] of xml.matchAll(
          /<Contents>([\s\S]*?)<\/Contents>/g
        )) {
          objects.push({
            key: tag(entry!, "Key"),
            size: Number(tag(entry!, "Size")),
            etag: tag(entry!, "ETag").replaceAll('"', ""),
          })
        }
        token =
          tag(xml, "IsTruncated") === "true"
            ? tag(xml, "NextContinuationToken")
            : ""
      } while (token)
      return objects
    },

    /** For local setup and tests. R2 buckets are created in Cloudflare. */
    async createBucket(bucket: string) {
      await send(address(bucket), { method: "PUT" }, [409])
    },
  }
}
