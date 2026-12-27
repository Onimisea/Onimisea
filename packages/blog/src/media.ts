export type MediaKind = "image" | "video" | "captions"

const MB = 1024 * 1024

interface MediaType {
  kind: MediaKind
  extension: string
  maxBytes: number
  matches: (bytes: Uint8Array) => boolean
}

const ascii = (bytes: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...bytes.subarray(start, end))
const startsWith = (bytes: Uint8Array, signature: number[], at = 0) =>
  signature.every((value, index) => bytes[at + index] === value)

// Keep in step with the media_type_and_size constraint in the database.
const TYPES: Record<string, MediaType> = {
  "image/jpeg": {
    kind: "image",
    extension: "jpg",
    maxBytes: 10 * MB,
    matches: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  },
  "image/png": {
    kind: "image",
    extension: "png",
    maxBytes: 10 * MB,
    matches: (b) =>
      startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  },
  "image/webp": {
    kind: "image",
    extension: "webp",
    maxBytes: 10 * MB,
    matches: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
  },
  "video/mp4": {
    kind: "video",
    extension: "mp4",
    maxBytes: 200 * MB,
    matches: (b) =>
      ascii(b, 4, 8) === "ftyp" &&
      /^(iso[m2-9]|mp4[12]|avc1|dash|M4V )$/.test(ascii(b, 8, 12)),
  },
  "text/vtt": {
    kind: "captions",
    extension: "vtt",
    maxBytes: MB,
    matches: (b) =>
      ascii(b, startsWith(b, [0xef, 0xbb, 0xbf]) ? 3 : 0, 9).startsWith(
        "WEBVTT"
      ),
  },
}

/** Bytes needed by matchesType. */
export const SIGNATURE_BYTES = 16

const lookup = (mime: string) =>
  Object.hasOwn(TYPES, mime) ? TYPES[mime] : undefined

export function checkUpload(
  mime: string,
  size: number
): { ok: true; kind: MediaKind } | { ok: false; error: string } {
  const type = lookup(mime)
  if (!type)
    return {
      ok: false,
      error:
        "Use a JPEG, PNG or WebP image, an MP4 video or a VTT caption file",
    }
  if (!Number.isInteger(size) || size <= 0)
    return { ok: false, error: "The file is empty" }
  if (size > type.maxBytes) {
    return {
      ok: false,
      error: `This type can be at most ${type.maxBytes / MB} MB`,
    }
  }
  return { ok: true, kind: type.kind }
}

export function matchesType(mime: string, start: Uint8Array): boolean {
  return lookup(mime)?.matches(start) ?? false
}

export function newObjectKey(mime: string): string {
  const type = lookup(mime)
  if (!type) throw new Error(`Unsupported type: ${mime}`)
  return `${crypto.randomUUID()}.${type.extension}`
}
