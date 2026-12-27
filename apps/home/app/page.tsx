import { SiteLinkButton } from "@/components/site-link-button"
import { ProductsSection } from "@/components/products-section"
import { BlogSection } from "@/components/blog-section"
import { AboutCopy } from "@/components/about-copy"
import { pageMetadata } from "@/lib/page-metadata"
import type { Metadata } from "next"
import Image from "next/image"

import hero from "./hero.module.css"
import { monthlyPrice, setupPrice } from "./services/managed-ai-website/copy"

export const metadata: Metadata = pageMetadata({
  path: "/",
  title: "Onimisea | Managed Services, Products & Engineering",
  description:
    "Explore Ahmed Tijani’s products, led by WeFit, see his managed services for businesses, and review his past software and AI engineering projects.",
})

export default function Page() {
  return (
    <div
      data-scroll-gutter=""
      className="grid text-center site-section-spacing max-lg:[--scroll-trail-gutter:left] lg:text-left"
    >
      <section
        data-scroll-gutter=""
        className={`${hero.surface} max-lg:[--scroll-trail-gutter:right]`}
        aria-labelledby="home-hero-heading"
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="relative site-content grid items-center gap-8 pt-10 pb-20 mobile-xl:gap-12 mobile-xl:pt-14 md:gap-14 md:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:pt-24 xl:gap-20 xl:pt-28">
          <div
            data-scroll-content=""
            className="w-full max-w-2xl max-lg:justify-self-center lg:pt-8"
          >
            <h1
              id="home-hero-heading"
              className="site-hero-heading [--site-hero-desktop-size:clamp(2.4rem,4vw,4rem)]"
            >
              I build products and run managed
              <span className={hero.warm}>{" services"}</span>{" "}
              <span className={`${hero.accent} block`}>for businesses.</span>
            </h1>
            <p className="mt-6 max-w-xl site-lead-copy text-pretty text-cool-silver max-lg:mx-auto sm:mt-8 lg:text-justify">
              I’m Ahmed Tijani, a software and AI engineer and co-founder of
              WeFit. Onimisea is where I share what I’m building, offer managed
              services to businesses and document the systems I’ve shipped.
            </p>
            <SiteLinkButton
              href="#managed-services"
              variant="brand"
              size="lg"
              className="mt-8 min-h-11"
            >
              Explore managed services
            </SiteLinkButton>
          </div>
          <div
            data-scroll-content=""
            className={`${hero.frame} relative w-full max-w-2xl rounded-2xl max-lg:justify-self-center sm:rounded-3xl lg:max-w-none xl:rounded-[2rem]`}
          >
            <div className="relative z-10 aspect-[4/3] overflow-hidden rounded-[inherit] bg-deep-navy-black">
              <Image
                src="/images/hero/founders-growth.webp"
                alt="Two founders discussing a plan together at a desk"
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(min-width: 1600px) 707px, (min-width: 1024px) 45vw, (min-width: 747px) 672px, 90vw"
                className={hero.photo}
              />
            </div>
          </div>
        </div>
      </section>
      <div
        id="offerings"
        className="mt-(--section-gap) grid gap-y-(--section-gap)"
      >
        <section
          id="managed-services"
          tabIndex={-1}
          aria-labelledby="managed-services-heading"
          className="grid scroll-mt-8 items-center lg:grid-cols-2 lg:gap-x-12 lg:pb-(--site-section-padding)"
        >
          <div>
            <Image
              src="/images/managed-services/visit-confirmation.webp"
              alt="A homeowner has a visit scheduled for Tuesday at 10 a.m."
              width={1448}
              height={1086}
              sizes="(min-width: 100rem) 696px, (min-width: 64rem) 45vw, (min-width: 46.67rem) 42rem, 90vw"
              className="mx-auto h-auto w-full max-w-2xl rounded-2xl lg:max-w-none"
            />
          </div>
          <div className="mt-10 pb-(--site-section-padding) md:mt-14 lg:mt-0 lg:pb-0">
            <div
              data-scroll-content=""
              className="w-full max-w-2xl max-lg:mx-auto"
            >
              <p className="mb-3 text-sm font-bold text-[color:color-mix(in_srgb,var(--color-solar-orange)_65%,var(--color-midnight-navy))] sm:text-base">
                AI-optimised Website for home services
              </p>
              <h2
                id="managed-services-heading"
                className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl xl:text-5xl"
              >
                Let homeowners book while you’re out on a job.
              </h2>
              <div className="mt-5 space-y-4 site-body-copy text-muted-foreground">
                <p>
                  A homeowner needs a repair this week. While you’re with
                  another customer, they can speak with your website’s voice
                  assistant to see if you do the work, cover their area, and
                  have a time that suits them.
                </p>
                <p>
                  Help more local homeowners find you and schedule visits, so
                  your team spends less time on callbacks and more time on jobs
                  that fit.
                </p>
              </div>
              <p className="mt-4 text-base font-bold sm:text-lg">
                {setupPrice} setup. {monthlyPrice} per month.
              </p>
              <SiteLinkButton
                href="/services/managed-ai-website"
                variant="brand"
                size="lg"
                className="mt-8 min-h-12 max-w-full px-6 text-base font-semibold whitespace-normal"
              >
                Explore the benefits
              </SiteLinkButton>
            </div>
          </div>
        </section>
        <ProductsSection />
      </div>
      <BlogSection />
      <section
        id="about"
        aria-labelledby="about-heading"
        className={`${hero.surface} ${hero.reversed} mt-(--section-gap) [--muted-foreground:var(--color-cool-silver)]`}
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="relative site-content grid items-center gap-8 pt-20 pb-14 mobile-xl:gap-12 md:gap-14 md:pt-24 md:pb-20 lg:grid-cols-[minmax(0,28rem)_minmax(0,42rem)] lg:justify-center lg:gap-12 lg:pt-36 lg:pb-24">
          <div
            className={`${hero.frame} relative w-full max-w-md justify-self-center rounded-2xl sm:rounded-3xl xl:rounded-[2rem]`}
          >
            <Image
              src="/images/about/ahmed-portrait-direct.webp"
              alt="Portrait of Ahmed Tijani wearing a navy suit"
              width={1122}
              height={1402}
              sizes="(min-width: 498px) 448px, 90vw"
              className="relative z-10 h-auto w-full rounded-[inherit]"
            />
          </div>
          <AboutCopy />
        </div>
      </section>
    </div>
  )
}
