import { screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ArticleList } from "../../features/articles/article-list.tsx"
import { Dashboard } from "../../features/articles/dashboard.tsx"
import { MediaScreen } from "../../features/media/media-screen.tsx"
import { PreviewScreen } from "../../features/preview/preview-screen.tsx"
import { SettingsScreen } from "../../features/settings/settings-screen.tsx"
import { AdminShell } from "../../features/shell/admin-shell.tsx"
import { TopicsScreen } from "../../features/taxonomy/topics-screen.tsx"
import * as articles from "../../features/articles/data.ts"
import * as media from "../../features/media/data.ts"
import * as settings from "../../features/settings/data.ts"
import * as terms from "../../features/taxonomy/data.ts"
import * as upload from "../../features/media/upload.ts"
import { asset, renderAdmin } from "./helpers.tsx"

const push = vi.fn()
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace: vi.fn() }), usePathname: () => "/articles" }))
vi.mock("../../features/articles/data.ts", async (original) => ({ ...(await original()), listArticles: vi.fn(), createArticle: vi.fn(), duplicateArticle: vi.fn(), dashboard: vi.fn() }))
vi.mock("../../features/taxonomy/data.ts", () => ({ listTerms: vi.fn(), saveTerm: vi.fn(), mergeTerm: vi.fn(), deleteTerm: vi.fn() }))
vi.mock("../../features/media/data.ts", async (original) => ({ ...(await original()), listMedia: vi.fn(), getMedia: vi.fn() }))
vi.mock("../../features/media/upload.ts", () => ({ uploadFile: vi.fn() }))
vi.mock("../../features/settings/data.ts", () => ({ loadSettings: vi.fn(), saveSettings: vi.fn(), publishedChoices: vi.fn() }))

const summary = { id: "a1", title: "First post", status: "draft" as const, slug: null, publishAt: null, updatedAt: "2026-12-20T10:00:00Z", category: "Field" }
const term = { id: "t1", name: "Field", slug: "field", active: true, uses: 2 }
const user = () => userEvent.setup()

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(articles.listArticles).mockResolvedValue({ rows: [summary], total: 45 })
  vi.mocked(articles.createArticle).mockResolvedValue("new-id")
  vi.mocked(articles.duplicateArticle).mockResolvedValue("copy-id")
  vi.mocked(articles.dashboard).mockResolvedValue({ drafts: [summary], published: [], activity: [{ id: 1, event: "published", object_type: "article", object_id: "a1", created_at: "2026-12-20T10:00:00Z" }] })
  vi.mocked(terms.listTerms).mockImplementation(async (_, kind) => (kind === "categories" ? [term, { ...term, id: "t2", name: "Other", uses: 0 }] : []))
  vi.mocked(media.listMedia).mockResolvedValue({ rows: [asset("m1")] as never, total: 1 })
  vi.mocked(media.getMedia).mockResolvedValue(new Map())
  vi.mocked(settings.loadSettings).mockResolvedValue({ featured_article_id: null, default_social_media_id: null, publisher_name: "Onimisea", publisher_avatar_media_id: null })
  vi.mocked(settings.publishedChoices).mockResolvedValue([{ id: "a1", title: "First post" }])
})

describe("shell", () => {
  it("navigates the sections, marks the current one and signs out", async () => {
    const { admin } = renderAdmin(<AdminShell><p>page</p></AdminShell>)
    const nav = screen.getByRole("navigation", { name: "Admin" })
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Dashboard", "Articles", "Media", "Topics", "Settings"])
    expect(within(nav).getByRole("link", { name: "Articles" }).getAttribute("aria-current")).toBe("page")
    await user().click(screen.getByRole("button", { name: "Open menu" }))
    expect(await screen.findByRole("dialog")).toBeTruthy()
    await user().keyboard("{Escape}")
    await user().click(screen.getByRole("button", { name: "Sign out" }))
    expect(admin.signOut).toHaveBeenCalled()
  })
})

describe("articles", () => {
  it("lists, filters, searches and pages", async () => {
    renderAdmin(<ArticleList />)
    expect((await screen.findByRole("link", { name: "First post" })).getAttribute("href")).toBe("/articles/a1")
    await user().selectOptions(screen.getByLabelText("Status"), "published")
    await user().selectOptions(screen.getByLabelText("Sort by"), "title")
    await user().type(screen.getByLabelText("Search titles"), "zebra")
    await waitFor(() => expect(articles.listArticles).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ status: "published", sort: "title", search: "zebra", page: 1 })))
    await user().click(screen.getByRole("button", { name: "Next" }))
    await waitFor(() => expect(articles.listArticles).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ page: 2 })))
  })

  it("opens a blank article for writing, and duplicates one", async () => {
    renderAdmin(<ArticleList />)
    expect((await screen.findByRole("link", { name: "New article" })).getAttribute("href")).toBe("/articles/new")
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(articles.createArticle).not.toHaveBeenCalled()
    await user().click(await screen.findByRole("button", { name: "Duplicate First post" }))
    await waitFor(() => expect(push).toHaveBeenCalledWith("/articles/copy-id"))
  })

  it("explains an empty list and a failure", async () => {
    vi.mocked(articles.listArticles).mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ rows: [], total: 0 })
    renderAdmin(<ArticleList />)
    await user().click(await screen.findByRole("button", { name: "Try again" }))
    expect(await screen.findByText("No articles found")).toBeTruthy()
  })

  it("summarises work on the dashboard", async () => {
    renderAdmin(<Dashboard />)
    expect(await screen.findByRole("link", { name: "First post" })).toBeTruthy()
    expect(screen.getByText("Nothing published yet")).toBeTruthy()
    expect(screen.getByText(/Article published/)).toBeTruthy()
  })
})

describe("media", () => {
  it("shows files, uploads with progress and offers a retry", async () => {
    vi.mocked(upload.uploadFile).mockImplementationOnce(async (_api, _file, options) => { options!.progress!(40); throw new Error("The upload failed. Try again") }).mockResolvedValue("m2")
    renderAdmin(<MediaScreen />)
    expect((await screen.findByRole("img", { name: "m1.png" })).getAttribute("src")).toBe("/signed/m1")
    await user().upload(screen.getByLabelText("Upload files"), new File(["x"], "new.png", { type: "image/png" }))
    expect(await screen.findByText(/upload failed/i)).toBeTruthy()
    await user().click(screen.getByRole("button", { name: "Retry" }))
    await waitFor(() => expect(upload.uploadFile).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(media.listMedia).toHaveBeenCalledTimes(2))
  })

  it("cancels an upload", async () => {
    vi.mocked(upload.uploadFile).mockImplementation((_api, _file, options) => new Promise((_, reject) => options!.signal!.addEventListener("abort", () => reject(new DOMException("x", "AbortError")))))
    renderAdmin(<MediaScreen />)
    await user().upload(screen.getByLabelText("Upload files"), new File(["x"], "slow.png", { type: "image/png" }))
    await user().click(await screen.findByRole("button", { name: "Cancel upload" }))
    await waitFor(() => expect(screen.queryByText("slow.png")).toBeNull())
  })

  it("deletes only after confirmation, and says when a file is in use", async () => {
    const { api } = renderAdmin(<MediaScreen />)
    api.deleteMedia.mockRejectedValueOnce(Object.assign(new Error("fk"), { status: 409 }))
    await user().click(await screen.findByRole("button", { name: "Delete m1.png" }))
    expect(api.deleteMedia).not.toHaveBeenCalled()
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }))
    expect(await screen.findByText(/still used/)).toBeTruthy()
  })
})

describe("topics", () => {
  it("adds, renames, archives, merges and deletes", async () => {
    renderAdmin(<TopicsScreen />)
    const categories = (await screen.findByRole("heading", { name: "Categories" })).closest("section")!
    await user().type(within(categories).getByLabelText("New category"), "Ideas")
    await user().click(within(categories).getByRole("button", { name: "Add" }))
    expect(terms.saveTerm).toHaveBeenCalledWith(expect.anything(), "categories", { name: "Ideas" })
    await user().click(await within(categories).findByRole("button", { name: "Rename Field" }))
    const name = within(categories).getByLabelText("Name of Field")
    await user().clear(name)
    await user().type(name, "Fields")
    await user().click(within(categories).getByRole("button", { name: "Save" }))
    expect(terms.saveTerm).toHaveBeenCalledWith(expect.anything(), "categories", { id: "t1", name: "Fields", active: true })
    await user().click(await within(categories).findByRole("button", { name: "Archive Field" }))
    expect(terms.saveTerm).toHaveBeenCalledWith(expect.anything(), "categories", { id: "t1", name: "Field", active: false })
    await user().selectOptions(within(categories).getByLabelText("Merge Field into"), "t2")
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Merge" }))
    expect(terms.mergeTerm).toHaveBeenCalledWith(expect.anything(), "categories", "t1", "t2")
    expect(within(categories).queryByRole("button", { name: "Delete Field" })).toBeNull()
    await user().click(await within(categories).findByRole("button", { name: "Delete Other" }))
    await user().click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }))
    expect(terms.deleteTerm).toHaveBeenCalledWith(expect.anything(), "categories", "t2")
    expect(screen.getByText("No tags yet")).toBeTruthy()
  })
})

describe("settings", () => {
  it("saves the featured article", async () => {
    renderAdmin(<SettingsScreen />)
    await screen.findByRole("option", { name: "First post" })
    await user().selectOptions(screen.getByLabelText("Featured article"), "a1")
    await user().click(screen.getByRole("button", { name: "Save settings" }))
    await waitFor(() => expect(settings.saveSettings).toHaveBeenCalledWith(expect.anything(), { featured_article_id: "a1", default_social_media_id: null, publisher_name: "Onimisea", publisher_avatar_media_id: null }))
    expect(await screen.findByText("Settings saved")).toBeTruthy()
  })
})

describe("preview", () => {
  const draft = {
    article: { publish_at: null },
    revision: { title: "My draft", subtitle: "Sub", excerpt: "", featured_media_id: "m1", featured_poster_id: null, featured_captions_id: null, featured_alt: "Cover", featured_transcript: null, body: { type: "doc", content: [{ type: "paragraph", attrs: { id: "p" }, content: [{ type: "text", text: "Body text" }] }] } },
    media: { m1: { url: "/signed/m1", kind: "image", width: 4, height: 3 } },
  }

  it("shows the draft as it will publish", async () => {
    renderAdmin(<PreviewScreen id="a1" framed />, (api) => api.preview.mockResolvedValue(draft))
    expect(await screen.findByRole("heading", { level: 1, name: "My draft" })).toBeTruthy()
    expect(screen.getByRole("img", { name: "Cover" })).toBeTruthy()
    expect(screen.getByText("Body text")).toBeTruthy()
  })

  it("offers desktop and phone widths", async () => {
    renderAdmin(<PreviewScreen id="a1" />)
    const frame = screen.getByTitle("Article preview")
    expect(frame.getAttribute("src")).toBe("/preview-frame/a1")
    expect(frame.className).toContain("w-full")
    await user().click(screen.getByRole("button", { name: "Phone" }))
    expect(screen.getByTitle("Article preview").className).toContain("w-[390px]")
  })

  it("says what stops a draft from being shown", async () => {
    renderAdmin(<PreviewScreen id="a1" framed />, (api) => api.preview.mockRejectedValue(Object.assign(new Error("The content is not valid"), { details: ["block 0: invalid alt"] })))
    expect((await screen.findByRole("alert")).textContent).toContain("invalid alt")
  })
})
