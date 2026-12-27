import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"

import { Breadcrumb } from "../src/components/breadcrumb.tsx"

const trail = [{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: "A post" }]

describe("breadcrumb", () => {
  const page = new DOMParser().parseFromString(renderToStaticMarkup(<Breadcrumb items={trail} />), "text/html")

  it("links back to each parent and marks the current page", () => {
    expect(page.querySelector("nav")?.getAttribute("aria-label")).toBe("Breadcrumb")
    expect([...page.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"))).toEqual(["/", "/blog"])
    expect(page.querySelector('[aria-current="page"]')?.textContent).toBe("A post")
  })

  it("separates with slashes that are not read aloud, never arrows", () => {
    const separators = [...page.querySelectorAll('li [aria-hidden="true"]')]
    expect(separators.map((s) => s.textContent)).toEqual(["/", "/"])
    expect(page.querySelector("svg")).toBeNull()
  })
})

it("is solar orange with only the current page in bold", () => {
  const page = new DOMParser().parseFromString(renderToStaticMarkup(<Breadcrumb items={trail} />), "text/html")
  expect(page.querySelector("ol")?.className).toContain("text-solar-orange")
  expect(page.querySelector('[aria-current="page"]')?.className).toBe("font-bold")
  for (const link of page.querySelectorAll("a")) expect(link.className).not.toMatch(/font-(semi)?bold/)
})
