import { cleanup, render, screen } from "@testing-library/react"
import type { ContentDocument, ContentNode } from "@workspace/blog/content"
import { afterEach, describe, expect, it } from "vitest"

import { ArticleContent, type ArticleMedia } from "../src/components/article-content.tsx"

afterEach(cleanup)

const text = (value: string, ...marks: object[]) => ({ type: "text", text: value, marks }) as ContentNode
const p = (...content: ContentNode[]): ContentNode => ({ type: "paragraph", content })
const node = (type: string, attrs: object = {}, content?: ContentNode[]) => ({ type, attrs, content }) as ContentNode
const media: ArticleMedia = {
  img: { url: "/img.png", kind: "image", width: 800, height: 600 },
  vid: { url: "/vid.mp4", kind: "video" },
  cap: { url: "/cap.vtt", kind: "captions" },
}
const show = (...content: ContentNode[]) =>
  render(<ArticleContent document={{ type: "doc", content } as ContentDocument} media={media} />).container

describe("article content", () => {
  it("renders headings with anchors, below the page title", () => {
    show(node("heading", { level: 2 }, [text("Getting started")]), node("heading", { level: 3 }, [text("More")]))
    expect(screen.getByRole("heading", { level: 2, name: "Getting started" }).id).toBe("getting-started")
    expect(screen.getByRole("heading", { level: 3 }).id).toBe("more")
  })

  it("renders formatting and safe links, never underlined", () => {
    const container = show(
      p(
        text("b", { type: "bold" }),
        text("i", { type: "italic" }),
        text("s", { type: "strike" }),
        text("c", { type: "code" }),
        node("hardBreak"),
        text("out", { type: "link", attrs: { href: "https://example.com" } }),
        text("in", { type: "link", attrs: { href: "/blog" } }),
        text("bad", { type: "link", attrs: { href: "javascript:alert(1)" } }),
      ),
    )
    for (const tag of ["strong", "em", "s", "code", "br"]) expect(container.querySelector(tag)).toBeTruthy()
    expect(screen.getByRole("link", { name: "out" }).getAttribute("rel")).toBe("noopener noreferrer")
    expect(screen.getByRole("link", { name: "in" }).getAttribute("rel")).toBeNull()
    expect(screen.queryByRole("link", { name: "bad" })).toBeNull()
    expect(container.innerHTML).not.toMatch(/(?<!no-)underline/)
  })

  it("renders lists, quotes, callouts, code and dividers", () => {
    const item = (value: string) => node("listItem", {}, [p(text(value))])
    const container = show(
      node("bulletList", {}, [item("a")]),
      node("orderedList", { start: 3 }, [item("b")]),
      node("taskList", {}, [node("taskItem", { checked: true }, [p(text("done"))]), node("taskItem", { checked: false }, [p(text("todo"))])]),
      node("blockquote", { attribution: "Ada" }, [p(text("quoted"))]),
      node("callout", { tone: "warning" }, [p(text("careful"))]),
      node("codeBlock", { language: "ts" }, [text("const a = 1")]),
      node("horizontalRule"),
    )
    expect(container.querySelector("ol")!.getAttribute("start")).toBe("3")
    expect(screen.getByRole("img", { name: "Done" })).toBeTruthy()
    expect(screen.getByRole("img", { name: "Not done" })).toBeTruthy()
    expect(screen.getByText("Ada")).toBeTruthy()
    expect(screen.getByRole("note").textContent).toContain("Warning")
    expect(container.querySelector("pre code")!.textContent).toBe("const a = 1")
    expect(container.querySelector("hr")).toBeTruthy()
  })

  it("renders images, videos and galleries", () => {
    const container = show(
      node("image", { mediaId: "img", alt: "A chart", caption: "Sales", align: "wide", href: "/blog" }),
      node("video", { mediaId: "vid", posterId: "img", captionsId: "cap", caption: "Demo", transcript: "Words" }),
      node("gallery", {}, [node("image", { mediaId: "img", alt: "" })]),
    )
    const image = screen.getByRole("img", { name: "A chart" })
    expect([image.getAttribute("width"), image.getAttribute("loading")]).toEqual(["800", "lazy"])
    expect(screen.getByRole("link", { name: "A chart" })).toBeTruthy()
    expect(screen.getByText("Sales").tagName).toBe("FIGCAPTION")
    const video = container.querySelector("video")!
    expect([video.hasAttribute("controls"), video.hasAttribute("autoplay"), video.getAttribute("preload"), video.getAttribute("poster")]).toEqual([true, false, "metadata", "/img.png"])
    expect(video.querySelector("track")!.getAttribute("src")).toBe("/cap.vtt")
    expect(screen.getByText("Transcript")).toBeTruthy()
  })

  it("says when a file is unavailable", () => {
    show(node("image", { mediaId: "gone", alt: "x" }), node("video", { mediaId: "img" }))
    expect(screen.getAllByText("Media unavailable")).toHaveLength(2)
  })

  it("renders accessible tables and link cards", () => {
    const cell = (type: string, value: string) => node(type, { colspan: 1, rowspan: 1 }, [p(text(value))])
    show(
      node("table", {}, [node("tableRow", {}, [cell("tableHeader", "Name")]), node("tableRow", {}, [cell("tableCell", "Ada")])]),
      node("linkCard", { href: "https://example.com", title: "Read", description: "More" }),
      node("linkCard", { href: "javascript:x", title: "Bad" }),
    )
    expect(screen.getByRole("columnheader", { name: "Name" })).toBeTruthy()
    expect(screen.getByRole("cell", { name: "Ada" })).toBeTruthy()
    expect(screen.getByRole("link", { name: /Read/ }).textContent).toContain("More")
    expect(screen.queryByRole("link", { name: /Bad/ })).toBeNull()
  })

  it("ignores anything unknown", () => {
    const container = show(node("script", {}, [text("alert(1)")]))
    expect(container.textContent).toBe("")
  })
})
