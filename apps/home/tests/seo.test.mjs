// Search and discovery checks against a running build of the site.
// BASE_URL=http://localhost:4173 npm test
/* global process */
/* eslint-disable turbo/no-undeclared-env-vars */
import assert from "node:assert/strict"
import http from "node:http"
import { test } from "node:test"

const base = new URL(process.env.BASE_URL ?? "http://localhost:4173")
const origin = "https://onimisea.com"
const paths = [
  "/",
  "/services/managed-ai-website",
  "/work",
  "/blog",
  "/privacy",
  "/terms",
]
const searchCrawlers = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "Claude-SearchBot",
  "PerplexityBot",
]

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const request = http.request(
      {
        hostname: base.hostname,
        port: base.port,
        path,
        headers: { host: base.host, ...headers },
      },
      (response) => {
        let body = ""
        response.setEncoding("utf8")
        response.on("data", (chunk) => (body += chunk))
        response.on("end", () =>
          resolve({
            status: response.statusCode,
            headers: response.headers,
            body,
          })
        )
      }
    )
    request.on("error", reject)
    request.end()
  })
}

const withoutScripts = (html) => html.replace(/<script\b.*?<\/script>/gs, "")
const meta = (html, key) =>
  html.match(
    new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`)
  )?.[1]
const canonical = (html) =>
  html.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
    .map((match) => JSON.parse(match[1]))
    .flatMap((data) => data["@graph"] ?? [data])
const expectedUrl = (path) => (path === "/" ? origin : `${origin}${path}`)

test("robots.txt allows search crawlers and names the sitemap", async () => {
  const { status, body } = await get("/robots.txt")
  assert.equal(status, 200)
  assert.match(body, /User-Agent: \*\s+Allow: \//i)
  assert.match(body, new RegExp(`Sitemap: ${origin}/sitemap.xml`))
  assert.doesNotMatch(body, /Disallow: \/\s*$/m)
  for (const crawler of searchCrawlers)
    assert.ok(body.includes(crawler), crawler)
})

test("sitemap lists exactly the public pages, besides posts", async () => {
  const { status, body } = await get("/sitemap.xml")
  assert.equal(status, 200)
  const listed = [...body.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
  const pages = listed.filter((url) => !/\/blog\/[a-z0-9-]+$/.test(url))
  assert.deepEqual(pages.sort(), paths.map(expectedUrl).sort())
})

for (const path of paths) {
  test(`${path} has its own metadata and can be indexed`, async () => {
    const { status, headers, body } = await get(`${path}?utm_source=test`)
    assert.equal(status, 200)
    assert.equal(canonical(body), expectedUrl(path))
    assert.equal(meta(body, "og:url"), expectedUrl(path))
    assert.ok(meta(body, "description"))
    assert.ok(meta(body, "og:title"))
    assert.ok(meta(body, "og:description"))
    assert.match(meta(body, "og:image") ?? "", /^https:\/\/onimisea\.com\//)
    assert.equal(meta(body, "twitter:card"), "summary_large_image")
    assert.equal(withoutScripts(body).match(/<h1\b/g)?.length, 1)
    const directives = `${headers["x-robots-tag"]} ${meta(body, "robots")}`
    assert.doesNotMatch(directives, /noindex|nosnippet|max-snippet/)
    assert.doesNotMatch(body, /data-nosnippet/)
  })
}

test("titles and descriptions are unique", async () => {
  const pages = await Promise.all(paths.map((path) => get(path)))
  const titles = pages.map((p) => p.body.match(/<title>(.*?)<\/title>/)[1])
  const descriptions = pages.map((p) => meta(p.body, "description"))
  assert.equal(new Set(titles).size, paths.length)
  assert.equal(new Set(descriptions).size, paths.length)
})

test("a missing page returns 404", async () => {
  const { status } = await get("/no-such-page")
  assert.equal(status, 404)
})

for (const [name, headers] of [
  ["www over https", { host: "www.onimisea.com" }],
  ["www over http", { host: "www.onimisea.com", "x-forwarded-proto": "http" }],
  ["apex over http", { host: "onimisea.com", "x-forwarded-proto": "http" }],
]) {
  test(`${name} redirects once to the preferred address`, async () => {
    for (const path of ["/", "/work?utm_source=test"]) {
      const response = await get(path, headers)
      assert.equal(response.status, 308, path)
      const target = new URL(response.headers.location)
      assert.equal(target.origin, origin)
      assert.equal(`${target.pathname}${target.search}`, path)
    }
  })
}

test("the preferred address does not redirect", async () => {
  const response = await get("/", {
    host: "onimisea.com",
    "x-forwarded-proto": "https",
  })
  assert.equal(response.status, 200)
})

test("structured data identifies the site, Onimisea and Ahmed", async () => {
  const entities = jsonLd((await get("/")).body)
  const byType = Object.fromEntries(entities.map((e) => [e["@type"], e]))
  assert.equal(byType.WebSite.url, origin)
  assert.equal(byType.Organization.name, "Onimisea")
  assert.equal(byType.Person.name, "Ahmed Tijani")
  assert.equal(byType.Organization.founder["@id"], byType.Person["@id"])
})

test("service structured data matches the visible offer", async () => {
  const { body } = await get("/services/managed-ai-website")
  const service = jsonLd(body).find((e) => e["@type"] === "Service")
  const visible = withoutScripts(body)
  assert.equal(service.name, "AI-optimised Website")
  assert.ok(visible.includes(service.name))
  assert.deepEqual(
    service.offers.map((offer) => offer.price),
    [797, 375]
  )
  assert.match(service.description, /browser-based voice assistant/)
  assert.doesNotMatch(
    service.description,
    /introductory|pricing (?:will )?change(?:s)? after/i
  )
  for (const offer of service.offers) {
    assert.equal(offer.priceCurrency, "USD")
    assert.ok(visible.includes(`$${offer.price}`), offer.price)
  }
})

test("the offer name is used on the homepage and service page", async () => {
  for (const path of ["/", "/services/managed-ai-website"]) {
    const html = withoutScripts((await get(path)).body)
    assert.match(html, /AI-optimised Website/, path)
    assert.doesNotMatch(html, /Managed AI Website|AI Talking Website/, path)
  }
})

test("offer lists setup and monthly rates without invented terms and Sera is voice-only", async () => {
  for (const path of ["/", "/services/managed-ai-website"]) {
    const html = withoutScripts((await get(path)).body)
    assert.ok(html.includes("$797"), path)
    assert.ok(html.includes("$375"), path)
    assert.doesNotMatch(
      html,
      /\$5,297|first.year|12 months|introductory (?:pricing|rates|offer)|pricing (?:will )?change(?:s)? after/i,
      path
    )
  }
  for (const path of paths) {
    const html = withoutScripts((await get(path)).body)
    assert.doesNotMatch(
      html,
      /voice or text|voice and text|speak or type|type or speak|text instead of voice/i,
      path
    )
  }
})

test("service page explains booking and supported systems", async () => {
  const html = withoutScripts((await get("/services/managed-ai-website")).body)
  for (const fact of [
    "How does a homeowner book a visit?",
    "confirmed once your calendar accepts it",
    "Jobber",
    "Housecall Pro",
    "Cal.com",
  ])
    assert.ok(html.includes(fact), fact)
})

test("every FAQ answer is in the server HTML", async () => {
  const html = withoutScripts((await get("/services/managed-ai-website")).body)
  assert.ok(html.match(/aria-expanded=/g)?.length >= 17)
  for (const answer of [
    "It suits home-service businesses",
    "Divide the current $375 monthly management fee",
  ])
    assert.ok(html.includes(answer), answer)
})

test("FAQ answers are readable without JavaScript", async () => {
  const { body } = await get("/services/managed-ai-website")
  assert.match(
    body,
    /<noscript><style>@layer base\{\[data-slot="accordion-content"\]\[hidden\]\{display:block!important/
  )
})

test("large images are served as compact files", async () => {
  const pages = await Promise.all(paths.map((path) => get(path)))
  for (const { body } of pages) {
    assert.doesNotMatch(body, /(hero|about|products)(%2F|\/)[\w-]+\.png/)
  }
})

test("links describe their destination", async () => {
  const html = withoutScripts((await get("/")).body)
  assert.doesNotMatch(html, />Read more</)
})

test("preloads the same text font files the styles use", async () => {
  const { body, headers } = await get("/services/managed-ai-website")
  const hints = `${body}\n${headers.link ?? ""}`
  const preloaded = [
    ...new Set(hints.match(/\/_next\/static\/[^"'<>\\ ]+\.woff2/g)),
  ]
  assert.equal(preloaded.length, 2, preloaded.join())
  const sheets = body.match(/\/_next\/static\/[^"'\\ ]+\.css/g)
  const css = (await Promise.all(sheets.map((s) => get(s))))
    .map((r) => r.body)
    .join()
  for (const font of preloaded) {
    assert.equal((await get(font)).status, 200, font)
    assert.ok(css.includes(font.split("/").pop()), font)
  }
})

test("images are resized to the requested width", async () => {
  const image = "%2Fimages%2Fmanaged-services%2Fvisit-confirmation.webp"
  const at = (w) =>
    get(`/_next/image?url=${image}&w=${w}&q=75`, {
      accept: "image/webp,*/*",
    })
  const [small, large] = await Promise.all([at(640), at(1920)])
  assert.equal(small.status, 200)
  assert.match(small.headers["content-type"], /image\/webp/)
  assert.ok(small.body.length < large.body.length * 0.7)
})

test("the hero image is requested at high priority", async () => {
  for (const path of ["/", "/services/managed-ai-website"]) {
    const { body, headers } = await get(path)
    const preloads = (
      body.match(/<link[^>]+rel="preload"[^>]*>/g) ?? []
    ).filter((tag) => /as="image"/.test(tag))
    for (const tag of preloads) assert.match(tag, /fetchpriority="high"/i, path)
    const hero = body.match(/<img[^>]+fetchpriority="high"[^>]*>/i)
    assert.ok(hero || headers.link?.includes("fetchpriority=high"), path)
  }
})

const ofType = (body, type) => jsonLd(body).find((e) => e["@type"] === type)

test("the work page is linked to the founder", async () => {
  const { body } = await get("/work")
  const profile = ofType(body, "ProfilePage")
  assert.equal(profile?.url, "https://onimisea.com/work")
  assert.equal(profile.mainEntity["@id"], ofType(body, "Person")["@id"])
})

test("the service page has breadcrumbs", async () => {
  const { body } = await get("/services/managed-ai-website")
  const items = ofType(body, "BreadcrumbList")?.itemListElement
  assert.deepEqual(
    items?.map((item) => item.item),
    [
      "https://onimisea.com/",
      "https://onimisea.com/services/managed-ai-website",
    ]
  )
})

test("Ask Sera has a shareable explanation that is honest", async () => {
  const html = withoutScripts((await get("/services/managed-ai-website")).body)
  const section = html.match(/<section[^>]+id="ask-sera".*?<\/section>/s)?.[0]
  assert.ok(section)
  for (const fact of [
    /Select Ask Sera/,
    /browser voice assistant/,
    /30-minute call/,
  ])
    assert.match(section, fact)
})

test("the service page says phone answering is not included", async () => {
  const html = withoutScripts((await get("/services/managed-ai-website")).body)
  assert.match(html, /Do you answer my phone calls\?/)
})

test("every page uses the current offer name", async () => {
  for (const path of paths) {
    const html = withoutScripts((await get(path)).body)
    assert.doesNotMatch(html, /AI Talking Website|Managed AI Website/, path)
  }
})

test("tracking parameters keep the clean canonical", async () => {
  const { body } = await get("/work?utm_source=ad&utm_campaign=x")
  assert.match(
    body,
    /<link rel="canonical" href="https:\/\/onimisea\.com\/work"/
  )
})

test("a trailing slash redirects once to the preferred address", async () => {
  const response = await get("/work/?utm_source=ad")
  assert.equal(response.status, 308)
  assert.match(response.headers.location, /\/work\?utm_source=ad$/)
})

test("the blog lists posts as cards, keeping the addresses the homepage links to", async () => {
  const html = withoutScripts((await get("/blog")).body)
  assert.doesNotMatch(html, /Latest articles|All articles/)
  for (const id of ["health-map", "bespoke-orders"])
    assert.match(
      html,
      new RegExp(
        `<article[^>]*aria-labelledby="${id}"[^>]*data-slot="card"|<article[^>]*data-slot="card"[^>]*aria-labelledby="${id}"`
      )
    )
})

test("the sitemap lists every published post with the date it last changed", async () => {
  const listing = withoutScripts((await get("/blog")).body)
  const posts = [
    ...new Set(
      [...listing.matchAll(/href="(\/blog\/[a-z0-9-]+)"/g)].map(
        (match) => match[1]
      )
    ),
  ]
  const sitemap = (await get("/sitemap.xml")).body
  for (const path of posts)
    assert.match(
      sitemap,
      new RegExp(`<loc>https://onimisea\\.com${path}</loc>\\s*<lastmod>`)
    )
})

test("every page renders the collapsed Sera voice launcher without a blocking dialog", async () => {
  for (const path of paths) {
    const html = withoutScripts((await get(path)).body)
    assert.match(html, /aria-label="Open Ask Sera voice panel"/, path)
    assert.doesNotMatch(html, /id="sera-voice-dialog"/, path)
    assert.doesNotMatch(html, /Continue and talk|Retell AI temporarily processes your microphone audio/, path)
  }
})
