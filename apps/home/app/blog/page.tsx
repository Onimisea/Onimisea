import { pageMetadata } from "@/lib/page-metadata"
import type { Metadata } from "next"

import { BlogPosts, blogIntro } from "@/components/blog-section"
import { PageHero } from "@/components/page-hero"

import hero from "../hero.module.css"

export const metadata: Metadata = pageMetadata({
  path: "/blog",
  title: "Blog | Onimisea",
  description: blogIntro,
})

export default function BlogPage() {
  return (
    <div data-scroll-gutter="" className="max-lg:[--scroll-trail-gutter:right]">
      <PageHero
        headingId="blog-heading"
        title={
          <>
            Building <span className={hero.accent}>WeFit and FashienOS</span>
          </>
        }
        description={blogIntro}
        action={{ href: "#health-map", label: "Read the blog" }}
      />

      <div
        data-scroll-gutter=""
        className="grid gap-10 py-10 text-center max-lg:[--scroll-trail-gutter:left] mobile-xl:gap-12 mobile-xl:py-12 md:py-16 lg:gap-16 lg:py-20 lg:text-left"
      >
        <BlogPosts />
      </div>
    </div>
  )
}
