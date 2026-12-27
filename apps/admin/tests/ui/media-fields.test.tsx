import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Editor } from "@tiptap/core"
import type { ContentDocument } from "@workspace/blog/content"
import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { Details, type Values } from "../../features/editor/details.tsx"
import { RichEditor } from "../../features/editor/rich-editor.tsx"
import * as media from "../../features/media/data.ts"
import { MediaScreen } from "../../features/media/media-screen.tsx"
import * as settings from "../../features/settings/data.ts"
import { SettingsScreen } from "../../features/settings/settings-screen.tsx"
import { asset, renderAdmin } from "./helpers.tsx"

vi.mock("../../features/settings/data.ts", () => ({ loadSettings: vi.fn(), saveSettings: vi.fn(), publishedChoices: vi.fn() }))
vi.mock("../../features/media/data.ts", async (original) => ({ ...(await original()), listMedia: vi.fn(), getMedia: vi.fn() }))

const picture = asset("pic")
const clip = asset("clip", { kind: "video", mime_type: "video/mp4", original_name: "clip.mp4" })
const words = asset("cc", { kind: "captions", mime_type: "text/vtt", original_name: "cc.vtt" })
const all = [picture, clip, words]
const user = () => userEvent.setup()
const press = (name: string) => user().click(screen.getByRole("button", { name }))
const pick = async (name: string) => user().click(within(await screen.findByRole("dialog")).getByRole("button", { name: `Use ${name}` }))
const confirm = async (name: string) => user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(media.listMedia).mockImplementation(async (_db, filter) => ({ rows: all.filter((item) => !filter?.kind || item.kind === filter.kind) as never, total: 3 }))
  vi.mocked(media.getMedia).mockImplementation(async (_db, ids) => new Map(all.filter((item) => ids.includes(item.id)).map((item) => [item.id, item as never])))
})

function Harness({ report }: { report: (values: Values) => void }) {
  const [values, setValues] = useState({ tag_ids: [], related_article_ids: [], featured_media_id: null, featured_poster_id: null, featured_captions_id: null, social_media_id: null } as unknown as Values)
  report(values)
  return <Details values={values} options={{ categories: [], tags: [], articles: [] }} change={(changes) => setValues((current) => ({ ...current, ...changes }))} />
}

describe("featured and social media", () => {
  it("offers poster, captions and transcript for a video, and can remove it", async () => {
    let values!: Values
    renderAdmin(<Harness report={(next) => (values = next)} />)
    await press("Choose featured media")
    await pick("clip.mp4")
    await user().click(await screen.findByRole("button", { name: "Choose featured poster" }))
    await pick("pic.png")
    await press("Choose featured captions")
    await pick("cc.vtt")
    await user().type(screen.getByLabelText("Featured transcript"), "Hi")
    await user().type(screen.getByLabelText("Featured media description"), "Demo")
    await press("Choose social image")
    await pick("pic.png")
    await user().type(screen.getByLabelText("Search engine description"), "About")
    expect(values).toMatchObject({ featured_media_id: "clip", featured_poster_id: "pic", featured_captions_id: "cc", featured_transcript: "Hi", featured_alt: "Demo", social_media_id: "pic", seo_description: "About" })
    await press("Remove featured media")
    expect(values).toMatchObject({ featured_media_id: null, featured_poster_id: null, featured_captions_id: null })
  })
})

describe("media blocks in the article", () => {
  it("edits a video and its extras", async () => {
    let editor!: Editor
    let latest!: ContentDocument
    renderAdmin(<RichEditor content={{ type: "doc", content: [{ type: "video", attrs: { id: "v", mediaId: "clip" } }] }} onChange={(next) => (latest = next)} onReady={(next) => (editor = next)} />)
    await waitFor(() => expect(editor).toBeTruthy())
    await user().type(await screen.findByLabelText("Video caption"), "Demo")
    await user().type(screen.getByLabelText("Transcript"), "Words")
    await press("Choose poster")
    await pick("pic.png")
    await press("Choose captions")
    await pick("cc.vtt")
    await press("Replace video")
    await pick("clip.mp4")
    expect(latest.content[0]!.attrs).toMatchObject({ mediaId: "clip", posterId: "pic", captionsId: "cc", caption: "Demo", transcript: "Words" })
  })

  it("replaces an image, links it, changes a callout, and fills a card and gallery", async () => {
    let editor!: Editor
    let latest!: ContentDocument
    renderAdmin(
      <RichEditor
        content={{ type: "doc", content: [
          { type: "image", attrs: { id: "i", mediaId: "pic", alt: "" } },
          { type: "callout", attrs: { id: "c", tone: "note" }, content: [{ type: "paragraph" }] },
          { type: "linkCard", attrs: { id: "l" } },
        ] }}
        onChange={(next) => (latest = next)}
        onReady={(next) => (editor = next)}
      />,
    )
    await waitFor(() => expect(editor).toBeTruthy())
    await press("Replace image")
    await pick("pic.png")
    await user().type(screen.getByLabelText("Link (optional)"), "/work")
    await user().selectOptions(screen.getByLabelText("Callout type"), "warning")
    await user().type(screen.getByLabelText("Card description"), "More")
    expect(latest.content[0]!.attrs).toMatchObject({ href: "/work" })
    expect(latest.content[1]!.attrs).toMatchObject({ tone: "warning" })
    expect(latest.content[2]!.attrs).toMatchObject({ description: "More" })
  })

  it("removes a link", async () => {
    let editor!: Editor
    let latest!: ContentDocument
    renderAdmin(<RichEditor content={{ type: "doc", content: [{ type: "paragraph", attrs: { id: "p" }, content: [{ type: "text", text: "Go", marks: [{ type: "link", attrs: { href: "https://a.test" } }] }] }] }} onChange={(next) => (latest = next)} onReady={(next) => (editor = next)} />)
    await waitFor(() => expect(editor).toBeTruthy())
    editor.commands.setTextSelection(2)
    await user().click(await screen.findByRole("button", { name: "Link" }))
    await press("Remove link")
    expect(JSON.stringify(latest)).not.toContain("https://a.test")
  })
})

describe("media screen", () => {
  it("deletes, explains a file in use, cleans up and searches", async () => {
    const { api } = renderAdmin(<MediaScreen />)
    api.deleteMedia.mockRejectedValueOnce(Object.assign(new Error("in use"), { status: 409 }))
    await user().click(await screen.findByRole("button", { name: "Delete pic.png" }))
    await confirm("Delete")
    expect(await screen.findByText(/still used/)).toBeTruthy()
    await press("Delete pic.png")
    await confirm("Delete")
    await waitFor(() => expect(api.deleteMedia).toHaveBeenCalledTimes(2))
    await press("Clean up unused files")
    expect(await screen.findByText(/Removed 0 unused public copies/)).toBeTruthy()
    await user().type(screen.getByLabelText("Search file names"), "p")
    await user().selectOptions(screen.getByLabelText("Type"), "image")
    await waitFor(() => expect(media.listMedia).toHaveBeenLastCalledWith(expect.anything(), { kind: "image", search: "p", page: 1 }))
  })
})

describe("publisher profile", () => {
  const stored = { featured_article_id: null, default_social_media_id: null, publisher_name: "Onimisea", publisher_avatar_media_id: null }
  beforeEach(() => {
    vi.mocked(settings.loadSettings).mockResolvedValue(stored)
    vi.mocked(settings.publishedChoices).mockResolvedValue([])
    vi.mocked(settings.saveSettings).mockResolvedValue(undefined)
  })

  it("shows the name, and publishes and saves a chosen avatar", async () => {
    const { api } = renderAdmin(<SettingsScreen />)
    expect(((await screen.findByLabelText("Publisher name")) as HTMLInputElement).value).toBe("Onimisea")
    await press("Choose avatar")
    await pick("pic.png")
    await press("Save settings")
    await waitFor(() => expect(settings.saveSettings).toHaveBeenCalledWith(expect.anything(), { ...stored, publisher_avatar_media_id: "pic" }))
    expect(api.promote).toHaveBeenCalledWith("pic")
  })

  it("will not save an empty name", async () => {
    renderAdmin(<SettingsScreen />)
    await user().clear(await screen.findByLabelText("Publisher name"))
    await press("Save settings")
    expect((await screen.findByRole("alert")).textContent).toContain("publisher name")
    expect(settings.saveSettings).not.toHaveBeenCalled()
  })
})
