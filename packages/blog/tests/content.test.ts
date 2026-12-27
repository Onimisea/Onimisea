import assert from "node:assert/strict"
import { test } from "node:test"

import { headings, mediaIds, publishProblems, validateDocument } from "../src/content.ts"

const media = "00000000-0000-4000-8000-000000000001"
const text = (value: string, marks?: unknown[]) => ({
  type: "text",
  text: value,
  ...(marks && { marks }),
})
const paragraph = (...content: unknown[]) => ({ type: "paragraph", content })
const doc = (...content: Record<string, unknown>[]) => ({
  type: "doc",
  content: content.map((node, index) => ({
    ...node,
    attrs: { id: `block-${index}`, ...(node.attrs as object | undefined) },
  })),
})
const valid = (...content: Record<string, unknown>[]) =>
  validateDocument(doc(...content)).ok
const errorOf = (input: unknown) => {
  const result = validateDocument(input)
  return result.ok ? "" : result.errors.join("\n")
}

const image = { type: "image", attrs: { mediaId: media, alt: "A chart" } }
const item = (...content: unknown[]) => ({ type: "listItem", content })
const cell = (type: string) => ({
  type,
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [paragraph(text("c"))],
})

test("accepts every supported block", () => {
  const result = validateDocument(
    doc(
      { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
      paragraph(
        text("Bold ", [
          { type: "bold" },
          { type: "italic" },
          { type: "strike" },
          { type: "code" },
        ]),
        { type: "hardBreak" },
        text("link", [
          {
            type: "link",
            attrs: {
              href: "https://example.com",
              target: "_blank",
              rel: null,
              class: null,
            },
          },
        ])
      ),
      {
        type: "bulletList",
        content: [
          item(paragraph(text("a")), {
            type: "bulletList",
            content: [item(paragraph(text("b")))],
          }),
        ],
      },
      {
        type: "orderedList",
        attrs: { start: 1, type: null },
        content: [item(paragraph(text("a")))],
      },
      {
        type: "taskList",
        content: [
          {
            type: "taskItem",
            attrs: { checked: true },
            content: [paragraph(text("done"))],
          },
        ],
      },
      {
        type: "blockquote",
        attrs: { attribution: "Ada" },
        content: [paragraph(text("q"))],
      },
      {
        type: "callout",
        attrs: { tone: "warning" },
        content: [paragraph(text("w"))],
      },
      {
        type: "codeBlock",
        attrs: { language: "ts" },
        content: [text("const a = 1")],
      },
      { type: "horizontalRule" },
      {
        type: "image",
        attrs: {
          mediaId: media,
          alt: "",
          caption: "Cap",
          align: "wide",
          href: "/blog",
        },
      },
      {
        type: "video",
        attrs: {
          mediaId: media,
          posterId: media,
          captionsId: media,
          caption: "c",
          transcript: "t",
        },
      },
      {
        type: "gallery",
        content: [image, { type: "video", attrs: { mediaId: media } }],
      },
      {
        type: "table",
        content: [
          {
            type: "tableRow",
            content: [cell("tableHeader"), cell("tableCell")],
          },
        ],
      },
      {
        type: "linkCard",
        attrs: {
          href: "mailto:a@example.com",
          title: "Write",
          description: "d",
        },
      },
      { type: "paragraph" }
    )
  )
  assert.deepEqual(result.ok ? [] : result.errors, [])
})

test("refuses things that are not a document", () => {
  for (const input of [
    null,
    "x",
    [],
    {},
    { type: "paragraph" },
    { type: "doc", content: "x" },
  ]) {
    assert.equal(validateDocument(input).ok, false)
  }
  assert.equal(validateDocument({ type: "doc", content: [] }).ok, true)
})

test("refuses unknown blocks, marks, attributes and keys", () => {
  assert.equal(valid({ type: "script" }), false)
  assert.equal(
    valid({ type: "iframe", attrs: { src: "https://x.test" } }),
    false
  )
  assert.equal(valid({ type: "paragraph", html: "<b>x</b>" }), false)
  assert.equal(valid({ type: "paragraph", attrs: { onclick: "x" } }), false)
  assert.equal(valid(paragraph(text("x", [{ type: "underline" }]))), false)
  assert.equal(valid(paragraph({ type: "text", text: 4 })), false)
  assert.equal(valid(paragraph({ type: "text", text: "" })), false)
  assert.equal(valid({ type: "constructor" }), false)
  assert.equal(valid({ type: "toString" }), false)
})

test("refuses unsafe addresses", () => {
  for (const href of [
    "javascript:alert(1)",
    "JAVASCRIPT:x",
    "data:text/html,x",
    "//evil.test",
    "/\\evil.test",
    " https://x.test",
    "https://x.test\nfoo",
    7,
  ]) {
    assert.equal(
      valid(paragraph(text("x", [{ type: "link", attrs: { href } }]))),
      false,
      String(href)
    )
    assert.equal(
      valid({ type: "linkCard", attrs: { href, title: "t" } }),
      false,
      String(href)
    )
  }
})

test("enforces structure and required attributes", () => {
  assert.match(
    errorOf(doc({ type: "heading", attrs: { level: 1 }, content: [] })),
    /level/
  )
  assert.match(
    errorOf(doc({ type: "image", attrs: { mediaId: media } })),
    /alt/
  )
  assert.match(
    errorOf(
      doc({
        type: "image",
        attrs: { mediaId: "https://x.test/a.png", alt: "" },
      })
    ),
    /mediaId/
  )
  assert.equal(valid(text("loose")), false)
  assert.equal(valid(item(paragraph())), false)
  assert.equal(valid({ type: "bulletList", content: [] }), false)
  assert.equal(valid({ type: "bulletList", content: [paragraph()] }), false)
  assert.equal(
    valid({ type: "codeBlock", content: [text("x", [{ type: "bold" }])] }),
    false
  )
  assert.equal(valid({ type: "horizontalRule", content: [paragraph()] }), false)
  assert.equal(valid({ type: "gallery", content: [paragraph()] }), false)
  assert.equal(
    valid({
      type: "callout",
      attrs: { tone: "danger" },
      content: [paragraph()],
    }),
    false
  )
})

test("requires a unique identifier on every top-level block", () => {
  assert.match(errorOf({ type: "doc", content: [{ type: "paragraph" }] }), /id/)
  const twice = { type: "paragraph", attrs: { id: "same" } }
  assert.match(errorOf({ type: "doc", content: [twice, twice] }), /id/)
})

test("limits nesting and size without overflowing", () => {
  let node: Record<string, unknown> = paragraph(text("deep"))
  for (let i = 0; i < 5000; i++) node = { type: "blockquote", content: [node] }
  assert.equal(valid(node), false)
  assert.equal(
    validateDocument(
      doc(...Array.from({ length: 6000 }, () => ({ type: "paragraph" })))
    ).ok,
    false
  )
  assert.equal(valid(paragraph(text("x".repeat(1_100_000)))), false)
})

test("lists referenced media once, in order", () => {
  const other = "00000000-0000-4000-8000-000000000002"
  const result = validateDocument(
    doc(image, {
      type: "gallery",
      content: [{ type: "video", attrs: { mediaId: other, posterId: media } }],
    })
  )
  assert.ok(result.ok)
  assert.deepEqual(mediaIds(result.document), [media, other])
})

test("lists headings for a table of contents with unique anchors", () => {
  const heading = (level: number, value: string) => ({
    type: "heading",
    attrs: { level },
    content: [text(value)],
  })
  const result = validateDocument(
    doc(
      heading(2, "Getting started!"),
      heading(3, "Getting started"),
      heading(2, "???"),
      { type: "blockquote", content: [heading(2, "Quoted")] }
    )
  )
  assert.ok(result.ok)
  assert.deepEqual(headings(result.document), [
    { level: 2, text: "Getting started!", anchor: "getting-started" },
    { level: 3, text: "Getting started", anchor: "getting-started-2" },
    { level: 2, text: "???", anchor: "section" },
  ])
})

test("a post needs a summary, image descriptions and video transcripts to be published", () => {
  const image = (alt: string) => ({ type: "image", attrs: { id: "i", mediaId: "m", alt } })
  const video = (transcript?: string) => ({ type: "video", attrs: { id: "v", mediaId: "m", transcript } })
  const doc = (...content: ReturnType<typeof image | typeof video>[]) => ({ type: "doc" as const, content })
  const none = { kind: null, alt: null, transcript: null }

  assert.deepEqual(publishProblems({ excerpt: "About", body: doc(image("A chart"), video("Words")), featured: none }), [])
  assert.deepEqual(publishProblems({ excerpt: "  ", body: doc(image(" "), video()), featured: none }), [
    "a summary",
    "a description for every image",
    "a transcript for every video",
  ])
  assert.deepEqual(publishProblems({ excerpt: "About", body: doc(), featured: { kind: "image", alt: "", transcript: null } }), ["a description for every image"])
  assert.deepEqual(publishProblems({ excerpt: "About", body: doc(), featured: { kind: "video", alt: null, transcript: " " } }), ["a transcript for every video"])
  // Found however deeply the block sits.
  const nested = { type: "doc" as const, content: [{ type: "gallery", attrs: { id: "g" }, content: [image("")] }] }
  assert.deepEqual(publishProblems({ excerpt: "About", body: nested, featured: none }), ["a description for every image"])
})
