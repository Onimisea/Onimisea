import Image from "next/image"
import { Fragment } from "react"

import trail from "@/app/homepage-trail.module.css"

import { HomepageTrailTurn } from "./homepage-trail-turn"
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

  return posts.map((post, index) => {
    const imageOnRight = index % 2 === 1
    const postRail = imageOnRight ? trail.blogSecondPost : trail.blogFirstPost

    return (
      <Fragment key={post.id}>
        {preview && imageOnRight && (
          <HomepageTrailTurn className={trail.blogTurn} />
        )}
        <article
          aria-labelledby={post.id}
          data-trail-part={preview ? "rail" : undefined}
          className={`grid items-center gap-6 lg:gap-12 ${imageOnRight ? "lg:grid-cols-[2fr_3fr]" : "lg:grid-cols-[3fr_2fr]"} ${preview ? `${trail.rail} ${postRail}` : ""}`}
        >
          <Image
            {...post.image}
            sizes="(min-width: 100rem) 835px, (min-width: 64rem) 52vw, (min-width: 46.67rem) 42rem, 90vw"
            className={`h-auto w-full max-w-2xl rounded-2xl max-lg:mx-auto lg:max-w-none ${imageOnRight ? "lg:order-last" : ""}`}
          />
          <div className="max-lg:mx-auto max-lg:max-w-2xl max-lg:text-center">
            <Heading
              id={post.id}
              tabIndex={preview ? undefined : -1}
              className="scroll-mt-8 rounded-sm text-3xl font-bold tracking-tight text-balance focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-4xl"
            >
              {post.title}
            </Heading>
            <p className="mt-4 text-base/7 text-muted-foreground sm:text-lg/8 lg:text-justify">
              {post.summary}
            </p>
            {preview && (
              <SiteLinkButton
                href={`/blog#${post.id}`}
                aria-label={post.linkLabel}
                variant="brand"
                size="lg"
                className="mt-6 min-h-12 px-6 text-base font-semibold"
              >
                Read more
              </SiteLinkButton>
            )}
          </div>
        </article>
      </Fragment>
    )
  })
}

export function BlogSection() {
  return (
    <section id="blog" aria-labelledby="blog-heading" className={trail.blog}>
      <div
        data-trail-part="rail"
        className={`${trail.rail} ${trail.blogIntro} grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-start lg:gap-12`}
      >
        <h2
          id="blog-heading"
          className="text-3xl font-bold tracking-tight text-balance mobile-lg:text-4xl sm:text-5xl xl:text-6xl"
        >
          Building WeFit and FashienOS
        </h2>
        <p className="max-w-xl text-base/7 text-muted-foreground max-lg:mx-auto sm:text-xl/8 lg:text-justify">
          {blogIntro}
        </p>
      </div>

      <div
        aria-hidden="true"
        data-trail-part="rail"
        className={`${trail.rail} ${trail.blogIntroGap}`}
      />
      <BlogPosts preview />
    </section>
  )
}
