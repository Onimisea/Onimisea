import { PageHero } from "@/components/page-hero"
import type { Metadata } from "next"

import hero from "../hero.module.css"

export const metadata: Metadata = {
  title: "Engineering Work | Onimisea",
  description:
    "Explore the software and AI systems Ahmed Tijani has shipped, including the Accessivo fintech platform.",
}

export default function WorkPage() {
  return (
    <>
      <PageHero
        headingId="work-heading"
        title={
          <>
            Engineering <span className={hero.accent}>Work</span>
          </>
        }
        subtitle="Software and AI systems I’ve shipped."
        description="See past projects across fintech, education, SaaS and supply chain, with the problem each system solved and the role I played in building it."
        action={{ href: "#projects", label: "View past engineering projects" }}
      />

      <article
        aria-labelledby="projects"
        className="grid items-center gap-8 py-10 text-center mobile-xl:py-12 md:py-16 lg:grid-cols-2 lg:gap-16 lg:py-20 lg:text-left"
      >
        <div>
          <h2
            id="projects"
            tabIndex={-1}
            className="mx-auto w-fit scroll-mt-8 rounded-sm text-3xl font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring mobile-lg:text-4xl sm:text-5xl lg:mx-0"
          >
            Accessivo
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base/7 text-pretty text-muted-foreground sm:text-lg/8 lg:mx-0">
            At Accessivo, I built the fintech platform as the sole engineer,
            from database design to deployment.
          </p>
        </div>
        <div
          className={`${hero.frame} relative mx-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl lg:max-w-none`}
        >
          <dl className="relative z-10 grid divide-y divide-white/20 rounded-[inherit] bg-midnight-navy px-3 text-center text-cool-silver mobile-sm:grid-cols-2 mobile-sm:divide-x mobile-sm:divide-y-0 mobile-sm:px-1 mobile-sm:py-6 sm:px-4 sm:py-8">
            <div className="grid content-start gap-1 px-2 py-4 mobile-sm:py-0">
              <dt className="row-start-2 text-sm sm:text-base">
                Users onboarded
              </dt>
              <dd className="row-start-1 font-heading text-2xl font-bold text-primary-hover mobile-sm:text-3xl sm:text-4xl xl:text-5xl">
                6,700+
              </dd>
            </div>
            <div className="grid content-start gap-1 px-2 py-4 mobile-sm:py-0">
              <dt className="row-start-2 text-sm sm:text-base">
                Transactions processed
              </dt>
              <dd className="row-start-1 font-heading text-2xl font-bold text-primary-hover mobile-sm:text-3xl sm:text-4xl xl:text-5xl">
                ₦35M+
              </dd>
            </div>
          </dl>
        </div>
      </article>
    </>
  )
}
