// The article body format: versioned block JSON, compatible with Tiptap.
// Everything is allowlisted. Add a block type here and in body_is_safe (SQL).

import { slugify } from "./slug.ts"

export const SCHEMA_VERSION = 1

export interface Mark {
  type: "bold" | "italic" | "strike" | "code" | "link"
  attrs?: Record<string, unknown>
}

export interface ContentNode {
  type: string
  attrs?: Record<string, unknown>
  content?: ContentNode[]
  text?: string
  marks?: Mark[]
}

export interface ContentDocument {
  type: "doc"
  content: ContentNode[]
}

export type Validation =
  { ok: true; document: ContentDocument } | { ok: false; errors: string[] }

export interface Heading {
  level: number
  text: string
  anchor: string
}

const MAX_DEPTH = 12
const MAX_NODES = 5000
const MAX_BYTES = 1_000_000

type Check = (value: unknown) => boolean
/** A required attribute rejects undefined; optional ones also accept null. */
type Attributes = Record<string, Check>

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Web, email, in-page or same-site addresses. No scripts or protocol-relative links. */
export function isSafeUrl(value: unknown): boolean {
  return (
    typeof value === "string" &&
    value.length <= 2000 &&
    !/[\s\u0000-\u001f]/.test(value) &&
    /^(https?:\/\/|mailto:|#|\/(?![/\\]))/i.test(value)
  )
}

const optional =
  (check: Check): Check =>
  (value) =>
    value === undefined || value === null || check(value)
const string =
  (max: number): Check =>
  (value) =>
    typeof value === "string" && value.length <= max
const integer =
  (min: number, max: number): Check =>
  (value) =>
    Number.isInteger(value) &&
    (value as number) >= min &&
    (value as number) <= max
const oneOf =
  (...values: unknown[]): Check =>
  (value) =>
    values.includes(value)
const mediaId: Check = (value) => typeof value === "string" && UUID.test(value)

const BLOCKS = [
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "taskList",
  "blockquote",
  "callout",
  "codeBlock",
  "horizontalRule",
  "image",
  "video",
  "gallery",
  "table",
  "linkCard",
]
const INLINE = ["text", "hardBreak"]

interface Spec {
  attrs?: Attributes
  /** Allowed child types. Absent means the node has no children. */
  children?: string[]
  /** Fewest children required. */
  min?: number
}

const cellAttrs: Attributes = {
  colspan: optional(integer(1, 20)),
  rowspan: optional(integer(1, 100)),
  colwidth: optional(
    (value) => Array.isArray(value) && value.every(integer(1, 2000))
  ),
}

const NODES: Record<string, Spec> = {
  paragraph: { children: INLINE },
  heading: { attrs: { level: integer(2, 6) }, children: INLINE },
  bulletList: { children: ["listItem"], min: 1 },
  orderedList: {
    attrs: {
      start: optional(integer(0, 100000)),
      type: optional(oneOf("1", "a", "A", "i", "I")),
    },
    children: ["listItem"],
    min: 1,
  },
  listItem: { children: BLOCKS, min: 1 },
  taskList: { children: ["taskItem"], min: 1 },
  taskItem: {
    attrs: { checked: (value) => typeof value === "boolean" },
    children: BLOCKS,
    min: 1,
  },
  blockquote: {
    attrs: { attribution: optional(string(200)) },
    children: BLOCKS,
    min: 1,
  },
  callout: {
    attrs: { tone: oneOf("note", "tip", "info", "warning") },
    children: BLOCKS,
    min: 1,
  },
  codeBlock: { attrs: { language: optional(string(40)) }, children: ["text"] },
  horizontalRule: {},
  image: {
    attrs: {
      mediaId,
      alt: string(300),
      caption: optional(string(500)),
      align: optional(oneOf("left", "center", "right", "wide")),
      href: optional(isSafeUrl),
    },
  },
  video: {
    attrs: {
      mediaId,
      posterId: optional(mediaId),
      captionsId: optional(mediaId),
      caption: optional(string(500)),
      transcript: optional(string(20000)),
    },
  },
  gallery: { children: ["image", "video"], min: 1 },
  table: { children: ["tableRow"], min: 1 },
  tableRow: { children: ["tableHeader", "tableCell"], min: 1 },
  tableHeader: { attrs: cellAttrs, children: BLOCKS, min: 1 },
  tableCell: { attrs: cellAttrs, children: BLOCKS, min: 1 },
  linkCard: {
    attrs: {
      href: isSafeUrl,
      title: string(200),
      description: optional(string(300)),
    },
  },
  hardBreak: {},
}

const MARKS: Record<Mark["type"], Attributes> = {
  bold: {},
  italic: {},
  strike: {},
  code: {},
  link: {
    href: isSafeUrl,
    title: optional(string(200)),
    target: optional(string(20)),
    rel: optional(string(100)),
    class: optional(string(100)),
  },
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

function checkAttrs(
  attrs: unknown,
  spec: Attributes,
  path: string,
  errors: string[]
) {
  if (attrs !== undefined && !isObject(attrs)) {
    errors.push(`${path}: attrs must be an object`)
    return
  }
  const given = attrs ?? {}
  for (const key of Object.keys(given)) {
    if (!Object.hasOwn(spec, key) && key !== "id")
      errors.push(`${path}: unknown attribute ${key}`)
  }
  for (const [key, check] of Object.entries(spec)) {
    if (!check(given[key])) errors.push(`${path}: invalid ${key}`)
  }
  if (given.id !== undefined && given.id !== null && !string(64)(given.id)) {
    errors.push(`${path}: invalid id`)
  }
}

export function validateDocument(input: unknown): Validation {
  const errors: string[] = []
  if (
    !isObject(input) ||
    input.type !== "doc" ||
    !Array.isArray(input.content)
  ) {
    return {
      ok: false,
      errors: ["The body must be a document with a list of blocks"],
    }
  }

  let count = 0
  const visit = (
    node: unknown,
    allowed: string[],
    path: string,
    depth: number
  ) => {
    if (errors.length > 20) return
    if (++count > MAX_NODES)
      return void errors.push("The article has too many blocks")
    if (depth > MAX_DEPTH) return void errors.push(`${path}: nested too deeply`)
    if (
      !isObject(node) ||
      typeof node.type !== "string" ||
      !allowed.includes(node.type)
    ) {
      return void errors.push(`${path}: this block is not allowed here`)
    }

    if (node.type === "text") {
      for (const key of Object.keys(node)) {
        if (!["type", "text", "marks"].includes(key))
          errors.push(`${path}: unknown key ${key}`)
      }
      if (typeof node.text !== "string" || node.text === "")
        errors.push(`${path}: empty text`)
      if (node.marks !== undefined && !Array.isArray(node.marks))
        errors.push(`${path}: invalid marks`)
      else
        for (const mark of (node.marks ?? []) as unknown[]) {
          const type = isObject(mark) ? String(mark.type) : ""
          if (!isObject(mark) || !Object.hasOwn(MARKS, type))
            errors.push(`${path}: unknown mark ${type}`)
          else
            checkAttrs(
              mark.attrs,
              MARKS[type as Mark["type"]],
              `${path} ${type}`,
              errors
            )
        }
      return
    }

    const spec = NODES[node.type]!
    for (const key of Object.keys(node)) {
      if (!["type", "attrs", "content"].includes(key))
        errors.push(`${path}: unknown key ${key}`)
    }
    checkAttrs(node.attrs, spec.attrs ?? {}, `${path} ${node.type}`, errors)
    if (
      node.content !== undefined &&
      (!Array.isArray(node.content) || !spec.children)
    ) {
      return void errors.push(`${path}: ${node.type} cannot have this content`)
    }
    const children = (node.content ?? []) as unknown[]
    if (children.length < (spec.min ?? 0))
      errors.push(`${path}: ${node.type} is empty`)
    children.forEach((child, index) => {
      // Code is plain text: no formatting inside it.
      if (
        node.type === "codeBlock" &&
        isObject(child) &&
        child.marks !== undefined
      ) {
        errors.push(`${path}: code cannot be formatted`)
      }
      visit(child, spec.children!, `${path}.${index}`, depth + 1)
    })
  }

  const ids = new Set<unknown>()
  input.content.forEach((block: unknown, index) => {
    visit(block, BLOCKS, `block ${index}`, 1)
    const id =
      isObject(block) && isObject(block.attrs) ? block.attrs.id : undefined
    if (!id || ids.has(id)) errors.push(`block ${index}: needs a unique id`)
    ids.add(id)
  })

  if (
    errors.length === 0 &&
    new TextEncoder().encode(JSON.stringify(input)).length > MAX_BYTES
  ) {
    errors.push("The article is too large")
  }
  return errors.length
    ? { ok: false, errors }
    : { ok: true, document: input as unknown as ContentDocument }
}

function* walk(nodes: ContentNode[]): Generator<ContentNode> {
  for (const node of nodes) {
    yield node
    if (node.content) yield* walk(node.content)
  }
}

export function mediaIds(document: ContentDocument): string[] {
  const ids = new Set<string>()
  for (const node of walk(document.content)) {
    for (const key of ["mediaId", "posterId", "captionsId"]) {
      const id = node.attrs?.[key]
      if (typeof id === "string") ids.add(id)
    }
  }
  return [...ids]
}

/** Top-level headings, with stable anchors for a table of contents. */
export function headings(document: ContentDocument): Heading[] {
  const used = new Map<string, number>()
  return document.content
    .filter((node) => node.type === "heading")
    .map((node) => {
      const text = (node.content ?? [])
        .map((child) => child.text ?? "")
        .join("")
      const base = slugify(text) || "section"
      const seen = (used.get(base) ?? 0) + 1
      used.set(base, seen)
      return {
        level: Number(node.attrs?.level),
        text,
        anchor: seen > 1 ? `${base}-${seen}` : base,
      }
    })
}

/** What a post still lacks before search engines and screen readers can use it. */
export function publishProblems(post: {
  excerpt: string
  body: ContentDocument
  featured: { kind: string | null; alt: string | null; transcript: string | null }
}): string[] {
  const nodes = [...walk(post.body.content)]
  const missing = (type: "image" | "video", key: "alt" | "transcript") =>
    (post.featured.kind === type && !post.featured[key]?.trim()) ||
    nodes.some((node) => node.type === type && !String(node.attrs?.[key] ?? "").trim())
  return [
    !post.excerpt.trim() && "a summary",
    missing("image", "alt") && "a description for every image",
    missing("video", "transcript") && "a transcript for every video",
  ].filter((problem): problem is string => Boolean(problem))
}
