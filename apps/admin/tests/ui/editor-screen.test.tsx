import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { EditorScreen } from "../../features/editor/editor-screen.tsx"
import * as articles from "../../features/articles/data.ts"
import * as media from "../../features/media/data.ts"
import * as settings from "../../features/settings/data.ts"
import * as terms from "../../features/taxonomy/data.ts"
import { renderAdmin } from "./helpers.tsx"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/articles/a1" }))
vi.mock("../../features/articles/data.ts", async (original) => ({ ...(await original()), loadDraft: vi.fn(), saveDraft: vi.fn(), createArticle: vi.fn(), listRevisions: vi.fn(), restoreRevision: vi.fn(), unarchiveArticle: vi.fn() }))
vi.mock("../../features/taxonomy/data.ts", () => ({ listTerms: vi.fn() }))
vi.mock("../../features/settings/data.ts", () => ({ publishedChoices: vi.fn() }))
vi.mock("../../features/media/data.ts", async (original) => ({ ...(await original()), listMedia: vi.fn(), getMedia: vi.fn() }))

const past = "2026-01-01T00:00:00.000Z"
const future = "2099-01-01T00:00:00.000Z"
function draft(article: object = {}, revision: object = {}) {
  return {
    article: { id: "a1", status: "draft", publish_at: null, lock_version: 3, ...article },
    revision: {
      id: "r1", title: "My title", slug: null, subtitle: null, excerpt: "", category_id: null,
      featured_media_id: null, featured_poster_id: null, featured_captions_id: null, featured_alt: null, featured_transcript: null,
      social_media_id: null, seo_title: null, seo_description: null, related_article_ids: [],
      body: { type: "doc", content: [{ type: "paragraph", attrs: { id: "p" }, content: [{ type: "text", text: "Hello there world" }] }] },
      ...revision,
    },
    tagIds: [],
  } as never
}
const user = () => userEvent.setup()
const show = (setup?: Parameters<typeof renderAdmin>[1]) => renderAdmin(<EditorScreen id="a1" delay={30} />, setup)
const saved = () => vi.mocked(articles.saveDraft).mock.calls.map((call) => call[3])
const title = () => screen.findByLabelText("Title")

beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  vi.mocked(articles.loadDraft).mockResolvedValue(draft())
  vi.mocked(articles.saveDraft).mockImplementation(async (_db, _id, version) => version + 1)
  vi.mocked(articles.listRevisions).mockResolvedValue([{ id: "r1", number: 2, title: "My title", updated_at: past, published_at: null }, { id: "r0", number: 1, title: "Old", updated_at: past, published_at: past }])
  vi.mocked(articles.restoreRevision).mockResolvedValue(4)
  vi.mocked(articles.unarchiveArticle).mockResolvedValue(4)
  vi.mocked(terms.listTerms).mockImplementation(async (_db, kind) => [{ id: kind, name: kind === "tags" ? "Workers" : "Engineering", slug: "x", active: true, uses: 0 }])
  vi.mocked(settings.publishedChoices).mockResolvedValue([{ id: "a2", title: "Another" }])
  vi.mocked(media.getMedia).mockResolvedValue(new Map())
})

describe("editor screen", () => {
  it("autosaves changes and suggests an address from the title", async () => {
    show()
    await user().type(await title(), " now")
    await waitFor(() => expect(saved().at(-1)).toMatchObject({ title: "My title now", slug: "my-title-now" }))
    expect(await screen.findByText(/^Saved/)).toBeTruthy()
    expect(screen.getByText(/3 words · 1 min read/)).toBeTruthy()
  })

  it("saves the article's details", async () => {
    show()
    await title()
    const act = user()
    await act.type(screen.getByLabelText("Subtitle"), "Sub")
    await act.type(screen.getByLabelText("Summary"), "Short")
    await act.selectOptions(await screen.findByLabelText("Category"), "categories")
    await act.click(screen.getByRole("checkbox", { name: "Workers" }))
    await act.click(screen.getByRole("checkbox", { name: "Another" }))
    await act.type(screen.getByLabelText("Search engine title"), "SEO")
    await waitFor(() => expect(Object.assign({}, ...saved())).toMatchObject({ subtitle: "Sub", excerpt: "Short", category_id: "categories", tag_ids: ["tags"], related_article_ids: ["a2"], seo_title: "SEO" }))
  })

  it("does not save an address until it is valid", async () => {
    show()
    const address = await screen.findByLabelText("Address")
    await user().type(address, "Bad Address")
    expect(screen.getByText(/lower case letters/)).toBeTruthy()
    expect(saved().some((change) => change.slug?.includes(" "))).toBe(false)
  })

  it("gives a new article an address from its title without it being retyped", async () => {
    const { api } = show()
    await title()
    expect((screen.getByLabelText("Address") as HTMLInputElement).value).toBe("my-title")
    await user().click(screen.getByRole("button", { name: "Publish" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }))
    await waitFor(() => expect(api.publish).toHaveBeenCalled())
    expect(saved().at(-1)).toMatchObject({ slug: "my-title" })
  })

  it("publishes the saved draft after confirmation", async () => {
    const { api } = show()
    await user().type(await title(), "!")
    await user().click(screen.getByRole("button", { name: "Publish" }))
    expect(api.publish).not.toHaveBeenCalled()
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }))
    await waitFor(() => expect(api.publish).toHaveBeenCalledWith("a1", 4, undefined))
    expect(await screen.findByText("Published")).toBeTruthy()
  })

  it("schedules for a chosen time", async () => {
    const { api } = show()
    await title()
    await user().type(screen.getByLabelText("Publish at"), "2099-03-04T09:30")
    await user().click(screen.getByRole("button", { name: "Schedule" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Schedule" }))
    await waitFor(() => expect(api.publish).toHaveBeenCalledWith("a1", 4, new Date("2099-03-04T09:30").toISOString()))
    expect(screen.getByText(/Times are in/)).toBeTruthy()
  })

  it("keeps a scheduled article scheduled when it is updated", async () => {
    vi.mocked(articles.loadDraft).mockResolvedValue(draft({ status: "published", publish_at: future }, { slug: "x" }))
    const { api } = show()
    await title()
    await user().click(screen.getByRole("button", { name: "Update schedule" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Update schedule" }))
    await waitFor(() => expect(api.publish).toHaveBeenCalledWith("a1", 3, future))
    expect(screen.getByRole("button", { name: "Publish now" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Cancel schedule" })).toBeTruthy()
  })

  it("updates and withdraws a live article", async () => {
    vi.mocked(articles.loadDraft).mockResolvedValue(draft({ status: "published", publish_at: past }, { slug: "x" }))
    const { api } = show()
    await title()
    expect(screen.queryByRole("button", { name: "Schedule" })).toBeNull()
    expect(screen.getByRole("button", { name: "Update" })).toBeTruthy()
    for (const [button, action] of [["Unpublish", "unpublish"], ["Archive", "archive"]] as const) {
      await user().click(await screen.findByRole("button", { name: button }))
      await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: button }))
      await waitFor(() => expect(api.withdraw).toHaveBeenCalledWith("a1", 3, action))
    }
  })

  it("shows why publishing was refused", async () => {
    const { api } = show()
    api.publish.mockRejectedValue(Object.assign(new Error("The content is not valid"), { details: ["block 0: invalid alt"] }))
    await title()
    await user().click(screen.getByRole("button", { name: "Publish" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }))
    expect((await screen.findByRole("alert")).textContent).toContain("invalid alt")
  })

  it("brings back an archived article", async () => {
    vi.mocked(articles.loadDraft).mockResolvedValue(draft({ status: "archived" }))
    show()
    await title()
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull()
    await user().click(screen.getByRole("button", { name: "Restore from archive" }))
    await waitFor(() => expect(articles.unarchiveArticle).toHaveBeenCalledWith(expect.anything(), "a1", 3))
  })

  it("restores an earlier version", async () => {
    show()
    await title()
    await user().click(await screen.findByRole("button", { name: "Restore version 1" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Restore" }))
    await waitFor(() => expect(articles.restoreRevision).toHaveBeenCalledWith(expect.anything(), "a1", "r0", 3))
    await waitFor(() => expect(articles.loadDraft).toHaveBeenCalledTimes(2))
  })

  it("saves before opening the preview", async () => {
    show()
    await user().type(await title(), "?")
    await user().click(screen.getByRole("button", { name: "Preview" }))
    await waitFor(() => expect(push).toHaveBeenCalledWith("/articles/a1/preview"))
    expect(saved().length).toBeGreaterThan(0)
  })

  it("stops when the article changed elsewhere", async () => {
    vi.mocked(articles.saveDraft).mockRejectedValue(Object.assign(new Error("changed"), { code: "PT409" }))
    show()
    await user().type(await title(), "x")
    expect(await screen.findByText(/changed somewhere else/)).toBeTruthy()
    await user().click(screen.getByRole("button", { name: "Discard mine and reload" }))
    await waitFor(() => expect(articles.loadDraft).toHaveBeenCalledTimes(2))
  })

  it("keeps unsaved work through a failure and recovers it next time", async () => {
    vi.mocked(articles.saveDraft).mockRejectedValue(new Error("offline"))
    const first = show()
    await user().type(await title(), " kept")
    expect(await screen.findByText(/Not saved: offline/)).toBeTruthy()
    first.unmount()

    vi.mocked(articles.saveDraft).mockImplementation(async (_db, _id, version) => version + 1)
    vi.clearAllMocks()
    show()
    expect(((await title()) as HTMLInputElement).value).toBe("My title kept")
    expect(screen.getByText(/Recovered changes/)).toBeTruthy()
    await waitFor(() => expect(saved().at(-1)).toMatchObject({ title: "My title kept" }))
  })

  it("explains a missing article", async () => {
    vi.mocked(articles.loadDraft).mockRejectedValue(new Error("Article not found"))
    show()
    expect((await screen.findByRole("alert")).textContent).toContain("Article not found")
  })
})

describe("writing a new article", () => {
  const blank = () => renderAdmin(<EditorScreen delay={30} />)
  const publish = () => screen.getByRole("button", { name: "Publish" }) as HTMLButtonElement

  beforeEach(() => vi.mocked(articles.createArticle).mockResolvedValue("n1"))

  it("is a blank page, and creates nothing until something is written", async () => {
    blank()
    expect(await screen.findByRole("heading", { name: "New article" })).toBeTruthy()
    expect(((await title()) as HTMLInputElement).value).toBe("")
    expect(screen.getByRole("textbox", { name: "Article body" })).toBeTruthy()
    expect(publish().disabled).toBe(true)
    expect(screen.queryByRole("button", { name: "Archive" })).toBeNull()
    expect(screen.queryByRole("heading", { name: "History" })).toBeNull()
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(articles.createArticle).not.toHaveBeenCalled()
    expect(articles.loadDraft).not.toHaveBeenCalled()
  })

  it("creates it once, on the first words, without interrupting the writing", async () => {
    blank()
    await user().type(await title(), "Fresh")
    await waitFor(() => expect(saved().at(-1)).toMatchObject({ title: "Fresh", slug: "fresh" }))
    await user().type(screen.getByLabelText("Title"), " start")
    await waitFor(() => expect(saved().at(-1)).toMatchObject({ title: "Fresh start" }))
    expect(articles.createArticle).toHaveBeenCalledTimes(1)
    expect(window.location.pathname).toBe("/articles/n1")
    expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("Fresh start")
  })

  it("can be published straight away", async () => {
    const { api } = blank()
    await user().type(await title(), "Go")
    await user().click(publish())
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Publish" }))
    await waitFor(() => expect(api.publish).toHaveBeenCalledWith("n1", 2, undefined))
    await waitFor(() => expect(articles.loadDraft).toHaveBeenCalledWith(expect.anything(), "n1"))
  })
})
