import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { ShareLinks } from "../src/components/share-links.tsx"

const url = "https://onimisea.com/blog/a-post"
const title = "Cost & quality: what’s next?"
const page = new DOMParser().parseFromString(renderToStaticMarkup(<ShareLinks url={url} title={title} />), "text/html")
const links = [...page.querySelectorAll("a")]
const names = ["LinkedIn", "Facebook", "WhatsApp", "X"]

describe("share links", () => {
  it("offers LinkedIn, Facebook, WhatsApp and X", () => {
    expect(links.map((a) => a.getAttribute("aria-label"))).toEqual(names.map((name) => `Share on ${name} (opens in a new tab)`))
    for (const link of links) {
      expect(link.textContent).toBe("")
      expect(link.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    }
    expect(links.map((a) => new URL(a.getAttribute("href")!).hostname)).toEqual(["www.linkedin.com", "www.facebook.com", "wa.me", "x.com"])
  })

  it("passes the address and title through intact", () => {
    const [linkedin, facebook, whatsapp, x] = links.map((a) => new URL(a.getAttribute("href")!).searchParams)
    expect(linkedin!.get("url")).toBe(url)
    expect(facebook!.get("u")).toBe(url)
    expect(whatsapp!.get("text")).toBe(`${title} ${url}`)
    expect([x!.get("url"), x!.get("text")]).toEqual([url, title])
  })

  it("opens a new tab without handing over this one", () => {
    for (const link of links) {
      expect(link.getAttribute("target")).toBe("_blank")
      expect(link.getAttribute("rel")).toBe("noopener noreferrer")
    }
  })

  it("stays in the middle of the screen as the page scrolls", () => {
    const rail = page.querySelector('[role="group"]')!
    for (const name of ["fixed", "top-1/2", "-translate-y-1/2", "flex-col"]) expect(rail.classList.contains(name)).toBe(true)
  })
})
