import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import * as site from "../lib/site.ts"

const source = (path) =>
  readFileSync(new URL(path, import.meta.url), "utf8").replace(/\s+/g, " ")

test("current offer lists only one-time setup and monthly management rates", () => {
  assert.equal(site.offer.setupPrice, 797)
  assert.equal(site.offer.monthlyPrice, 375)
  assert.ok(!Object.hasOwn(site.offer, "introductoryMonths"))
  assert.ok(!Object.hasOwn(site, "pricingNotice"))
  assert.match(site.offer.description, /voice/i)
})

test("public offer and Sera copy have no annual totals, invented pricing deadlines or dual-mode claims", () => {
  for (const path of [
    "../app/page.tsx",
    "../app/services/managed-ai-website/page.tsx",
    "../app/services/managed-ai-website/copy.ts",
    "../app/terms/page.tsx",
    "../app/privacy/page.tsx",
    "../components/hero-actions.tsx",
    "../lib/site.ts",
    "../lib/structured-data.ts",
  ]) {
    assert.doesNotMatch(
      source(path),
      /\$5,297|first.year|12 months|firstYearPrice|introductory|pricingNotice|pricing (?:will )?change(?:s)? after|voice or text|voice and text|speak or type|type or speak|text instead of voice/i,
      path
    )
  }
})

test("service copy consistently offers a 30-minute discovery call", () => {
  for (const path of [
    "../app/services/managed-ai-website/page.tsx",
    "../app/services/managed-ai-website/copy.ts",
  ]) {
    const copy = source(path)
    assert.match(copy, /30-minute (?:discovery )?call with Ahmed/, path)
    assert.doesNotMatch(copy, /20-minute (?:discovery )?call/, path)
  }
})

test("the service page lists the ongoing search optimisation deliverables", () => {
  const page = source("../app/services/managed-ai-website/page.tsx")
  assert.match(
    page,
    /technical SEO, on-page optimisation, local SEO, AI search optimisation and performance monitoring/i
  )
})

test("service FAQs explain website ownership and management cancellation", () => {
  const copy = source("../app/services/managed-ai-website/copy.ts")
  assert.ok(copy.includes("What happens to my website if I cancel ongoing management?"))
  assert.ok(copy.includes("You retain ownership of your website"))
  assert.ok(copy.includes("hand over your website files and content"))
  assert.ok(
    copy.includes("Hosting and AI services can be transferred where supported or discontinued")
  )
})
