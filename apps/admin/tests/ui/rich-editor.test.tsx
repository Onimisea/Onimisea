import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Editor } from "@tiptap/core"
import type { ContentDocument } from "@workspace/blog/content"
import { validateDocument } from "@workspace/blog/content"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { RichEditor } from "../../features/editor/rich-editor.tsx"
import * as media from "../../features/media/data.ts"
import { asset, renderAdmin } from "./helpers.tsx"

vi.mock("../../features/media/data.ts", async (original) => ({ ...(await original()), listMedia: vi.fn(), getMedia: vi.fn() }))

const ID = "00000000-0000-4000-8000-000000000001"
const paragraph = (id: string, text: string) => ({ type: "paragraph", attrs: { id }, content: [{ type: "text", text }] })
const two: ContentDocument = { type: "doc", content: [paragraph("a", "First"), paragraph("b", "Second")] }

beforeEach(() => {
  vi.mocked(media.listMedia).mockResolvedValue({ rows: [asset(ID)] as never, total: 1 })
  vi.mocked(media.getMedia).mockResolvedValue(new Map([[ID, asset(ID) as never]]))
})

async function open(content: ContentDocument = two) {
  let editor!: Editor
  let latest = content
  renderAdmin(<RichEditor content={content} onChange={(document) => (latest = document)} onReady={(instance) => (editor = instance)} />)
  await waitFor(() => expect(editor).toBeTruthy())
  await screen.findByRole("textbox", { name: "Article body" })
  const user = userEvent.setup()
  const press = (name: string) => user.click(screen.getByRole("button", { name }))
  const types = () => latest.content.map((node) => node.type)
  const texts = () => latest.content.map((node) => node.content?.[0]?.text)
  // The editor takes focus back on the next frame after an action.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 40))
  return { editor, user, press, types, texts, settle, latest: () => latest }
}

describe("rich editor", () => {
  it("formats text", async () => {
    const view = await open()
    view.editor.commands.selectAll()
    for (const name of ["Bold", "Italic", "Strikethrough"]) await view.press(name)
    for (const mark of ["bold", "italic", "strike"]) expect(JSON.stringify(view.latest())).toContain(`"${mark}"`)
    expect(screen.getByRole("button", { name: "Bold" }).getAttribute("aria-pressed")).toBe("true")
    // Code cannot be combined with other formatting.
    await view.press("Inline code")
    expect(JSON.stringify(view.latest())).not.toContain('"bold"')
    await view.press("Undo")
    await view.press("Redo")
  })

  it("changes text style and makes lists and quotes", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.user.selectOptions(screen.getByLabelText("Text style"), "2")
    expect(view.types()[0]).toBe("heading")
    await view.user.selectOptions(screen.getByLabelText("Text style"), "0")
    for (const [button, type] of [["Bulleted list", "bulletList"], ["Numbered list", "orderedList"], ["Checklist", "taskList"], ["Quote", "blockquote"]]) {
      await view.press(button!)
      expect(view.types()[0]).toBe(type)
      await view.press(button!)
    }
  })

  it("inserts every kind of block, ready for the backend", async () => {
    const view = await open()
    for (const block of ["callout", "codeBlock", "horizontalRule", "table", "linkCard"]) {
      view.editor.commands.setTextSelection(2)
      await view.user.selectOptions(screen.getByLabelText("Insert block"), block)
      expect(view.types()).toContain(block)
    }
    await view.settle()
    await view.user.type(await screen.findByLabelText("Card address"), "https://example.com")
    await view.user.type(screen.getByLabelText("Card title"), "Read")
    const result = validateDocument(view.latest())
    expect(result.ok ? [] : result.errors).toEqual([])
  })

  it("inserts an image from the library and describes it", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.user.selectOptions(screen.getByLabelText("Insert block"), "image")
    await view.user.click(await screen.findByRole("button", { name: `Use ${ID}.png` }))
    await view.user.type(await screen.findByLabelText("Description for screen readers"), "A chart")
    await view.user.type(screen.getByLabelText("Caption"), "Sales")
    await view.user.selectOptions(screen.getByLabelText("Placement"), "center")
    expect(view.latest().content.find((node) => node.type === "image")?.attrs).toMatchObject({ mediaId: ID, alt: "A chart", caption: "Sales", align: "center" })
  })

  it("builds a gallery", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.user.selectOptions(screen.getByLabelText("Insert block"), "gallery")
    await view.user.click(await screen.findByRole("button", { name: `Use ${ID}.png` }))
    await view.user.click(await screen.findByRole("button", { name: "Add to gallery" }))
    await view.user.click(await screen.findByRole("button", { name: `Use ${ID}.png` }))
    expect(view.latest().content.find((node) => node.type === "gallery")?.content).toHaveLength(2)
  })

  it("moves, duplicates and deletes blocks", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.press("Move down")
    expect(view.texts()).toEqual(["Second", "First"])
    await view.press("Move up")
    expect(view.texts()).toEqual(["First", "Second"])
    await view.press("Duplicate block")
    expect(view.texts()).toEqual(["First", "First", "Second"])
    expect(new Set(view.latest().content.map((node) => node.attrs?.id)).size).toBe(3)
    await view.press("Delete block")
    expect(view.texts()).toEqual(["First", "Second"])
  })

  it("edits tables", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.user.selectOptions(screen.getByLabelText("Insert block"), "table")
    const tools = await screen.findByRole("group", { name: "Table" })
    const rows = () => view.latest().content.find((node) => node.type === "table")!.content!
    await view.user.click(within(tools).getByRole("button", { name: "Add row" }))
    await view.user.click(within(tools).getByRole("button", { name: "Add column" }))
    expect([rows().length, rows()[0]!.content!.length]).toEqual([4, 4])
    await view.user.click(within(tools).getByRole("button", { name: "Delete row" }))
    await view.user.click(within(tools).getByRole("button", { name: "Delete column" }))
    await view.user.click(within(tools).getByRole("button", { name: "Header row" }))
    await view.user.click(within(tools).getByRole("button", { name: "Delete table" }))
    expect(view.types()).not.toContain("table")
  })

  it("adds only safe links", async () => {
    const view = await open()
    view.editor.commands.selectAll()
    await view.press("Link")
    const dialog = await screen.findByRole("dialog")
    await view.user.type(within(dialog).getByLabelText("Web address"), "javascript:alert(1)")
    await view.user.click(within(dialog).getByRole("button", { name: "Apply" }))
    expect(within(dialog).getByRole("alert").textContent).toMatch(/https/)
    await view.user.clear(within(dialog).getByLabelText("Web address"))
    await view.user.type(within(dialog).getByLabelText("Web address"), "https://example.com")
    await view.user.click(within(dialog).getByRole("button", { name: "Apply" }))
    expect(JSON.stringify(view.latest())).toContain('"href":"https://example.com"')
  })

  it("sets a code language and a quote's source", async () => {
    const view = await open()
    view.editor.commands.setTextSelection(2)
    await view.press("Quote")
    await view.settle()
    await view.user.type(screen.getByLabelText("Quote source"), "Ada")
    expect(view.latest().content[0]!.attrs?.attribution).toBe("Ada")
    view.editor.commands.setTextSelection(view.editor.state.doc.content.size - 2)
    await view.user.selectOptions(screen.getByLabelText("Insert block"), "codeBlock")
    await view.settle()
    await view.user.type(screen.getByLabelText("Code language"), "ts")
    expect(view.latest().content.find((node) => node.type === "codeBlock")?.attrs?.language).toBe("ts")
  })
})
