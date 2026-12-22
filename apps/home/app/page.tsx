import { AskSeraLink } from "@/components/hero-actions"
import { SiteLinkButton } from "@/components/site-link-button"
import { ProductsSection } from "@/components/products-section"
import { BlogSection } from "@/components/blog-section"
import { AboutCopy } from "@/components/about-copy"
import { HomepageTrailProgress } from "@/components/homepage-trail-progress"
import {
  HomepageTrailCurve,
  HomepageTrailTurn,
} from "@/components/homepage-trail-turn"
import type { Metadata } from "next"
import Image from "next/image"

import hero from "./hero.module.css"
import trail from "./homepage-trail.module.css"

export const metadata: Metadata = {
  title: "Onimisea | Managed Services, Products & Engineering",
  description:
    "Explore Ahmed Tijani’s products, led by WeFit, see his managed services for businesses, and review his past software and AI engineering projects.",
}

export default function Page() {
  return (
    <HomepageTrailProgress
      className={`${trail.page} ${trail.home} grid text-center [--section-gap:3rem] mobile-xl:[--section-gap:4rem] md:[--section-gap:5rem] lg:text-left lg:[--section-gap:6rem]`}
    >
      <section className={hero.surface} aria-labelledby="home-hero-heading">
        <div aria-hidden="true" className={`${hero.trails} ${trail.texture}`} />
        <div
          aria-hidden="true"
          data-trail-part="hero"
          className={trail.heroLead}
        >
          <HomepageTrailCurve shape="hero" />
        </div>
        <div className="relative site-content grid items-center gap-8 pt-10 pb-20 mobile-xl:gap-12 mobile-xl:pt-14 md:gap-14 md:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:pt-24 xl:gap-20 xl:pt-28">
          <div className="w-full max-w-2xl max-lg:justify-self-center lg:pt-8">
            <h1
              id="home-hero-heading"
              className="text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.08] font-bold tracking-tight text-balance lg:text-[clamp(2.4rem,4vw,4rem)]"
            >
              I build products and run managed
              <span className={hero.warm}>{" services"}</span>{" "}
              <span className={`${hero.accent} block`}>for businesses.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base/7 text-pretty text-cool-silver max-lg:mx-auto sm:mt-8 sm:text-xl/8 lg:text-justify">
              I’m Ahmed Tijani, a software and AI engineer and co-founder of
              WeFit. Onimisea is where I share what I’m building, offer managed
              services to businesses and document the systems I’ve shipped.
            </p>
            <AskSeraLink className="mt-8" />
          </div>
          <div
            className={`${hero.frame} relative w-full max-w-2xl rounded-2xl max-lg:justify-self-center sm:rounded-3xl lg:max-w-none xl:rounded-[2rem]`}
          >
            <div className="relative z-10 aspect-[4/3] overflow-hidden rounded-[inherit] bg-deep-navy-black">
              <Image
                src="/images/hero/founders-growth.png"
                alt="Two founders discussing a plan together at a desk"
                fill
                preload
                sizes="(min-width: 1600px) 707px, (min-width: 1024px) 45vw, (min-width: 747px) 672px, 90vw"
                className={hero.photo}
              />
            </div>
          </div>
        </div>
      </section>
      <HomepageTrailTurn className={trail.toServices} />
      <div id="offerings" className="grid">
        <section
          id="managed-services"
          aria-labelledby="managed-services-heading"
          data-trail-part="rail"
          className={`${trail.rail} ${trail.services} grid items-center lg:grid-cols-2 lg:gap-x-12`}
        >
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${trail.servicesPhoto}`}
          >
            <Image
              src="/images/managed-services/alder-plumbing-voice-booking-futuristic.webp"
              alt="Alder Plumbing website mockup showing a voice assistant confirming a customer’s estimate booking"
              width={1448}
              height={1086}
              sizes="(min-width: 100rem) 696px, (min-width: 64rem) 45vw, (min-width: 46.67rem) 42rem, 90vw"
              className="mx-auto h-auto w-full max-w-2xl rounded-2xl lg:max-w-none"
            />
          </div>
          <HomepageTrailTurn className={trail.servicesTurn} />
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${trail.servicesCopy}`}
          >
            <div className="w-full max-w-2xl max-lg:mx-auto">
              <h2
                id="managed-services-heading"
                className="text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl xl:text-5xl"
              >
                Managed AI Website
              </h2>
              <p className="mt-6 text-xl font-semibold text-foreground sm:text-2xl lg:text-justify">
                Give customers an answer and a way to book, even after hours.
              </p>
              <div className="mt-5 space-y-4 text-base/7 text-muted-foreground sm:text-lg/8 lg:text-justify">
                <p>
                  When a customer visits after hours, they can ask a question by
                  voice or text, find out if you can help and book an available
                  time. You get the enquiry details in your inbox.
                </p>
                <p>
                  I build and run the website, keep the assistant’s answers up
                  to date and send you a monthly report. The service is built
                  first for home-service businesses that book estimates or
                  appointments.
                </p>
              </div>
              <SiteLinkButton
                href="/services/managed-ai-website"
                variant="brand"
                size="lg"
                className="mt-8 min-h-12 max-w-full px-6 text-base font-semibold whitespace-normal"
              >
                See services
              </SiteLinkButton>
            </div>
          </div>
        </section>
        <HomepageTrailTurn className={trail.toProducts} />
        <ProductsSection />
      </div>
      <HomepageTrailTurn className={trail.toBlog} />
      <BlogSection />
      <HomepageTrailTurn className={trail.toAbout} />
      <section
        id="about"
        aria-labelledby="about-heading"
        className={`${hero.surface} ${hero.reversed} [--muted-foreground:var(--color-cool-silver)]`}
      >
        <div aria-hidden="true" className={`${hero.trails} ${trail.texture}`} />
        <div
          aria-hidden="true"
          data-trail-part="about"
          className={trail.aboutLead}
        >
          <HomepageTrailCurve shape="about" />
        </div>
        <div className="relative site-content grid items-center gap-8 pt-20 pb-14 mobile-xl:gap-12 md:gap-14 md:pt-24 md:pb-20 lg:grid-cols-[minmax(0,28rem)_minmax(0,42rem)] lg:justify-center lg:gap-12 lg:pt-36 lg:pb-24">
          <div
            className={`${hero.frame} relative w-full max-w-md justify-self-center rounded-2xl sm:rounded-3xl xl:rounded-[2rem]`}
          >
            <Image
              src="/images/about/ahmed-portrait-direct.png"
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
    </HomepageTrailProgress>
  )
}
