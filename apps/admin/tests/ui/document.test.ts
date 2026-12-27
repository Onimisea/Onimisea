import { Editor } from "@tiptap/core"
import { validateDocument } from "@workspace/blog/content"
import { describe, expect, it } from "vitest"

import { toDocument, wordCount } from "../../features/editor/document.ts"
import { editorExtensions } from "../../features/editor/extensions.ts"

const media = "00000000-0000-4000-8000-000000000001"
const text = (value: string, marks?: object[]) => ({ type: "text", text: value, ...(marks && { marks }) })
const p = (...content: object[]) => ({ type: "paragraph", content })

/** Every block the backend accepts. */
const stored = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
    p(
      text("bold", [{ type: "bold" }]),
      text("italic", [{ type: "italic" }]),
      text("strike", [{ type: "strike" }]),
      text("code", [{ type: "code" }]),
      text("link", [{ type: "link", attrs: { href: "https://example.com" } }]),
      { type: "hardBreak" },
      text("after"),
    ),
    { type: "bulletList", content: [{ type: "listItem", content: [p(text("a"))] }] },
    { type: "orderedList", attrs: { start: 1 }, content: [{ type: "listItem", content: [p(text("a"))] }] },
    { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [p(text("done"))] }] },
    { type: "blockquote", attrs: { attribution: "Ada" }, content: [p(text("q"))] },
    { type: "callout", attrs: { tone: "warning" }, content: [p(text("w"))] },
    { type: "codeBlock", attrs: { language: "ts" }, content: [text("const a = 1")] },
    { type: "horizontalRule" },
    { type: "image", attrs: { mediaId: media, alt: "A chart", caption: "Cap", align: "wide", href: "/blog" } },
    { type: "video", attrs: { mediaId: media, posterId: media, captionsId: media, caption: "c", transcript: "t" } },
    { type: "gallery", content: [{ type: "image", attrs: { mediaId: media, alt: "" } }, { type: "video", attrs: { mediaId: media } }] },
    {
      type: "table",
      content: [
        { type: "tableRow", content: [{ type: "tableHeader", content: [p(text("h"))] }] },
        { type: "tableRow", content: [{ type: "tableCell", content: [p(text("c"))] }] },
      ],
    },
    { type: "linkCard", attrs: { href: "https://example.com", title: "Read", description: "More" } },
    p(text("end")),
  ].map((node, index) => ({ ...node, attrs: { id: `b${index}`, ...(node as { attrs?: object }).attrs } })),
}

const load = (content: object) => new Editor({ extensions: editorExtensions(), content })

describe("what the editor saves", () => {
  it("is accepted by the backend for every block type", () => {
    const editor = load(stored)
    const result = validateDocument(toDocument(editor.getJSON()))
    expect(result.ok ? [] : result.errors).toEqual([])
    editor.destroy()
  })

  it("reloads without losing anything", () => {
    const first = load(stored)
    const saved = toDocument(first.getJSON())
    const second = load(saved)
    expect(toDocument(second.getJSON())).toEqual(saved)
    expect(saved.content.map((node) => node.type)).toEqual(stored.content.map((node) => node.type))
    expect(saved.content[9]!.attrs).toEqual(stored.content[9]!.attrs)
    first.destroy()
    second.destroy()
  })

  it("gives new and copied blocks their own identifiers", () => {
    const saved = toDocument({
      type: "doc",
      content: [p(text("a")), { ...p(text("b")), attrs: { id: "x" } }, { ...p(text("c")), attrs: { id: "x" } }],
    })
    const ids = saved.content.map((node) => node.attrs?.id)
    expect(new Set(ids).size).toBe(3)
    expect(ids[1]).toBe("x")
  })

  it("drops empty values and the empty line the editor keeps at the end", () => {
    const saved = toDocument({
      type: "doc",
      content: [{ type: "codeBlock", attrs: { language: null } }, { type: "paragraph" }],
    })
    expect(saved.content).toHaveLength(1)
    expect(saved.content[0]!.attrs).not.toHaveProperty("language")
    expect(toDocument({ type: "doc", content: [{ type: "paragraph" }] }).content).toEqual([])
  })

  it("refuses underline and unsafe links", () => {
    const editor = load({ type: "doc", content: [p(text("x"))] })
    expect(editor.schema.marks.underline).toBeUndefined()
    editor.commands.selectAll()
    editor.commands.setLink({ href: "javascript:alert(1)" })
    expect(JSON.stringify(editor.getJSON())).not.toContain("javascript")
    editor.destroy()
  })

  it("counts words", () => {
    expect(wordCount(toDocument(stored))).toBeGreaterThan(10)
    expect(wordCount({ type: "doc", content: [] })).toBe(0)
  })

  it("keeps a block's identifier while it is edited", () => {
    const editor = load({ type: "doc", content: [p(text("a"))] })
    editor.commands.setTextSelection(2)
    editor.commands.toggleBlockquote()
    const first = toDocument(editor.getJSON()).content[0]!.attrs!.id
    editor.commands.updateAttributes("blockquote", { attribution: "Ada" })
    expect(toDocument(editor.getJSON()).content[0]!.attrs!.id).toBe(first)
    editor.commands.insertContentAt(editor.state.doc.content.size, editor.getJSON().content![0]!)
    const ids = editor.getJSON().content!.map((node) => node.attrs?.id)
    expect(new Set(ids).size).toBe(ids.length)
    editor.destroy()
  })
})
