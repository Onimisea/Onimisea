import Image from "next/image"
import { SiteLinkButton } from "./site-link-button"

export const blogIntro =
  "I’m documenting how I build WeFit and FashienOS. I’ll share the product decisions, the engineering trade-offs and what I learn as each product develops."

const posts = [
  {
    id: "health-map",
    title: "What belongs on a health map?",
    summary:
      "A health record can tell you what happened. Designing WeFit Prevent starts with a different question. When someone opens their health map, can they see what needs attention next?",
    linkLabel: "Read more about the health map",
    image: {
      src: "/images/blog/health-map.webp",
      alt: "A person holding a phone displaying the WeFit Health Map",
      width: 777,
      height: 337,
    },
  },
  {
    id: "bespoke-orders",
    title: "Following a bespoke order from quote to fitting",
    summary:
      "In a bridal studio, a quote, a set of measurements and a deposit all belong to the same dress. That relationship is where I’m starting the design of FashienOS.",
    linkLabel: "Read more about bespoke orders",
    image: {
      src: "/images/blog/bespoke-order.webp",
      alt: "A tailor measuring fabric for a bespoke garment",
      width: 809,
      height: 372,
    },
  },
]

export function BlogPosts({ preview = false }: { preview?: boolean }) {
  const Heading = preview ? "h3" : "h2"
  const imageSizes = preview
    ? "(min-width: 100rem) 835px, (min-width: 64rem) 52vw, (min-width: 46.67rem) 42rem, 90vw"
    : "(min-width: 100rem) 696px, (min-width: 64rem) 44vw, (min-width: 46.67rem) 42rem, 90vw"

  return posts.map((post, index) => {
    const imageOnRight = index % 2 === 1
    const previewColumns = imageOnRight
      ? "lg:grid-cols-[2fr_3fr]"
      : "lg:grid-cols-[3fr_2fr]"
    const columns = preview ? previewColumns : "lg:grid-cols-2"

    return (
      <article
        key={post.id}
        aria-labelledby={post.id}
        className={`grid items-center gap-6 lg:gap-12 ${columns}`}
      >
        <Image
          {...post.image}
          sizes={imageSizes}
          className={`h-auto w-full max-w-2xl rounded-2xl max-lg:mx-auto lg:max-w-none ${imageOnRight ? "lg:order-last" : ""}`}
        />
        <div
          data-scroll-content=""
          className={`max-lg:mx-auto max-lg:max-w-2xl max-lg:text-center ${preview ? "" : "lg:grid lg:content-center lg:self-stretch"}`}
        >
          <Heading
            id={post.id}
            tabIndex={preview ? undefined : -1}
            className="scroll-mt-8 rounded-sm text-3xl font-bold tracking-tight text-balance focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-4xl"
          >
            {post.title}
          </Heading>
          <p className="mt-4 site-body-copy text-muted-foreground lg:text-justify">
            {post.summary}
          </p>
          {preview && (
            <SiteLinkButton
              href={`/blog#${post.id}`}
              variant="brand"
              size="lg"
              className="mt-6 min-h-12 max-w-full px-6 text-base font-semibold whitespace-normal"
            >
              {post.linkLabel}
            </SiteLinkButton>
          )}
        </div>
      </article>
    )
  })
}

export function BlogSection() {
  return (
    <section
      id="blog"
      aria-labelledby="blog-heading"
      className="mt-(--section-gap) pt-(--site-section-padding)"
    >
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-12">
        <h2
          id="blog-heading"
          className="text-3xl font-bold tracking-tight text-balance mobile-lg:text-4xl sm:text-5xl xl:text-6xl"
        >
          Building WeFit and FashienOS
        </h2>
        <p className="max-w-xl site-lead-copy text-muted-foreground max-lg:mx-auto lg:text-justify">
          {blogIntro}
        </p>
      </div>

      <div className="mt-10 grid gap-12 lg:mt-12">
        <BlogPosts preview />
      </div>
    </section>
  )
}
