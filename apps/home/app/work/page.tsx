import { JsonLd } from "@/components/json-ld"
import { PageHero } from "@/components/page-hero"
import { SiteLinkButton } from "@/components/site-link-button"
import { Card } from "@workspace/ui/components/card"
import { pageMetadata } from "@/lib/page-metadata"
import { workStructuredData } from "@/lib/structured-data"
import type { Metadata } from "next"

import hero from "../hero.module.css"
import {
  capabilities,
  deliverySteps,
  pastEmployers,
  technologyGroups,
  workDescription,
} from "./copy"
import work from "./work.module.css"

export const metadata: Metadata = pageMetadata({
  path: "/work",
  title: "Engineering Work | Onimisea",
  description:
    "Explore Ahmed Tijani's full-stack software and AI engineering capabilities, technical stack and approach to building secure production systems.",
})

const introClass =
  "site-body-copy mt-3 max-w-3xl text-pretty tablet:max-w-[calc(50%_-_1.5rem)]"
const cardGridClass =
  "grid gap-4 tablet:grid-cols-2 tablet:gap-5 tablet-landscape:grid-cols-3 desktop:gap-x-8 desktop:gap-y-9"
const iconTileClass =
  "flex shrink-0 items-center justify-center rounded-xl bg-deep-navy-black text-solar-orange"

export default function WorkPage() {
  return (
    <div data-scroll-gutter="" className="max-md:[--scroll-trail-gutter:left]">
      <JsonLd data={workStructuredData} />
      <div
        data-scroll-gutter=""
        className="max-md:[--scroll-trail-gutter:right]"
      >
        <PageHero
          headingId="work-heading"
          title={
            <>
              I engineer business-critical software{" "}
              <span className={hero.accent}>from idea to production</span>
            </>
          }
          description={workDescription}
          descriptionClassName="desktop:max-w-3xl"
          action={{
            href: "#engineering-capabilities",
            label: "Explore my capabilities",
          }}
        />
      </div>

      <div className={`${work.layout} grid py-(--work-edge-gap)`}>
        <section
          aria-labelledby="engineering-capabilities"
          data-scroll-trail-guide="right-to-left"
        >
          <div>
            <h2
              id="engineering-capabilities"
              tabIndex={-1}
              className="scroll-mt-8 rounded-sm site-section-heading focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring desktop:mx-3"
            >
              Engineering <span className={work.accent}>capabilities</span>
            </h2>
            <p
              className={`${introClass} text-foreground desktop:mx-3 desktop-lg:max-w-3xl`}
            >
              My work spans the engineering disciplines needed to take a product
              from an idea into a reliable system that serves real users.
            </p>
          </div>
          <div
            data-scroll-trail-grid=""
            className={`${cardGridClass} mt-(--work-grid-gap) desktop:mt-14`}
          >
            {capabilities.map(({ title, description, icon: Icon }) => (
              <Card
                as="article"
                data-scroll-content=""
                key={title}
                className={`${work.capabilityCard} min-w-0 p-4 mobile-xl:p-5 desktop:min-h-88 desktop:rounded-[1.75rem] desktop:px-8 desktop:pt-5 desktop:pb-6`}
              >
                <div
                  className={`${iconTileClass} size-11 tablet:size-14 desktop:h-24 desktop:w-[6.5rem] desktop:rounded-[1.5rem]`}
                >
                  <Icon
                    aria-hidden="true"
                    className="size-6 tablet:size-8 desktop:size-15"
                    strokeWidth={1.75}
                  />
                </div>
                <h3 className="mt-3 site-item-heading desktop:mt-2.5">
                  {title}
                </h3>
                <p className="mt-2 site-body-copy text-foreground">
                  {description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="delivery-heading"
          className={`${work.delivery} mt-(--work-section-gap) text-white`}
        >
          <div className="site-content">
            <div>
              <h2
                id="delivery-heading"
                className="site-section-heading desktop:mx-3"
              >
                How I <span className={hero.accent}>work</span>
              </h2>
              <p className={`${introClass} text-white desktop:mx-3`}>
                I take a product-focused approach to engineering. Every
                technical decision serves the people using the product and the
                real business goals it needs to achieve. I use AI to amplify my
                engineering capabilities and take responsibility for the
                architecture, correctness and long-term quality of the software
                I deliver.
              </p>
            </div>
            <ol
              className={`${work.deliverySteps} mt-(--work-grid-gap) grid tablet:grid-cols-2 desktop-md:grid-cols-4`}
            >
              {deliverySteps.map(({ title, description, icon: Icon }) => (
                <Card
                  as="li"
                  data-scroll-content=""
                  key={title}
                  className={`${work.deliveryStep} min-w-0 p-4 tablet:p-5 desktop:min-h-72 desktop:rounded-[1.75rem] desktop:px-7 desktop:py-5`}
                >
                  <Icon
                    aria-hidden="true"
                    className="size-8 text-solar-orange tablet:size-10 desktop:size-14"
                    strokeWidth={1.75}
                  />
                  <h3 className="mt-3 site-item-heading desktop:mt-2">
                    {title}
                  </h3>
                  <p className="mt-2 site-body-copy text-white">
                    {description}
                  </p>
                  <span aria-hidden="true" className={work.deliveryConnector} />
                </Card>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="stack-heading"
          className="mt-(--work-section-gap)"
        >
          <div>
            <h2
              id="stack-heading"
              className="site-section-heading desktop:mx-3"
            >
              Technical <span className={work.accent}>stack</span>
            </h2>
            <p className={`${introClass} text-foreground desktop:mx-3`}>
              I work across the frontend, backend, AI and data layers,
              infrastructure and security. I choose tools that fit the product
              and the requirements of the system.
            </p>
          </div>
          <div className={`${cardGridClass} mt-(--work-grid-gap)`}>
            {technologyGroups.map(({ title, description, icon: Icon }) => (
              <Card
                as="article"
                data-scroll-content=""
                key={title}
                className={`${work.stackCard} min-w-0 p-4 mobile-xl:p-5 desktop:rounded-[1.75rem] desktop:px-7 desktop:pt-4 desktop:pb-5`}
              >
                <div className="flex items-center gap-3 desktop:gap-5">
                  <div
                    className={`${iconTileClass} size-9 tablet:size-10 desktop:size-16 desktop:rounded-2xl`}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-5 tablet:size-6 desktop:size-10"
                      strokeWidth={1.75}
                    />
                  </div>
                  <h3 className="site-item-heading">{title}</h3>
                </div>
                <p className="mt-3 site-body-copy text-foreground desktop:mt-4">
                  {description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="past-employers" className={work.employers}>
          <div>
            <h2
              id="past-employers"
              className={`site-section-heading ${work.employerLead} scroll-mt-8 desktop:mx-4`}
            >
              Past <span className={work.accent}>employers</span>
            </h2>
            <ul className="divide-y divide-midnight-navy/15 pl-7 tablet:pl-9 desktop:pl-24">
              {pastEmployers.map(
                ({
                  name,
                  href,
                  linkLabel = "Visit website",
                  role,
                  description,
                }) => (
                  <li
                    key={name}
                    data-scroll-layout=""
                    className={`${work.employerRow} grid gap-3 py-4 tablet:grid-cols-[minmax(0,calc(50%_-_1.875rem))_minmax(0,1fr)] tablet:gap-6 tablet:py-5 desktop:grid-cols-[minmax(0,calc(50%_-_3rem))_minmax(0,1fr)] desktop:items-start desktop:gap-0 desktop:py-3`}
                  >
                    <div>
                      <h3 className="site-item-heading">{name}</h3>
                      {role && (
                        <p className="mt-1 site-supporting-copy font-semibold">
                          {role}
                        </p>
                      )}
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${linkLabel} for ${name}`}
                        className="mt-2 inline-flex min-h-6 items-center rounded-sm text-sm font-semibold text-[color:color-mix(in_srgb,var(--color-solar-orange)_70%,var(--color-midnight-navy))] hover:text-midnight-navy focus:text-midnight-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        {linkLabel}
                      </a>
                    </div>
                    <div className="min-w-0 tablet:border-l tablet:border-midnight-navy/15 tablet:pl-6 desktop:px-12 desktop:py-2">
                      <p className="max-w-2xl site-body-copy text-foreground">
                        {description}
                      </p>
                    </div>
                  </li>
                )
              )}
            </ul>
          </div>
        </section>
      </div>

      <section
        aria-labelledby="engineering-writing-heading"
        className={`${hero.surface} ${hero.reversed}`}
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content pt-16 pb-12 text-center mobile-xl:pt-20 mobile-xl:pb-14 tablet:pt-24 tablet:pb-20 tablet-landscape:pt-32">
          <h2 id="engineering-writing-heading" className="site-section-heading">
            Engineering <span className={hero.accent}>writing</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl site-body-copy text-pretty text-cool-silver">
            The blog is where I document the product and engineering decisions
            behind my work, including the problems I encounter, architectural
            trade-offs, implementation details and what I learn along the way.
          </p>
          <p className="mx-auto mt-3 max-w-2xl site-body-copy text-pretty text-cool-silver">
            Follow the development of WeFit and FashienOS and explore my
            engineering writing.
          </p>
          <SiteLinkButton
            href="/blog"
            variant="outline-brand"
            size="lg"
            className="mt-6 min-h-11 px-5"
          >
            Read the blog
          </SiteLinkButton>
        </div>
      </section>
    </div>
  )
}
