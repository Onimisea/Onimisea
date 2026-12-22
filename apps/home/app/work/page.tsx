import { HomepageTrailProgress } from "@/components/homepage-trail-progress"
import { HomepageTrailTurn } from "@/components/homepage-trail-turn"
import { PageHero } from "@/components/page-hero"
import { SiteLinkButton } from "@/components/site-link-button"
import type { Metadata } from "next"

import hero from "../hero.module.css"
import trail from "../homepage-trail.module.css"
import {
  capabilities,
  deliverySteps,
  pastEmployers,
  technologyGroups,
  workDescription,
} from "./copy"
import work from "./work.module.css"

export const metadata: Metadata = {
  title: "Engineering Work | Onimisea",
  description:
    "Explore Ahmed Tijani's full-stack software and AI engineering capabilities, technical stack and approach to building secure production systems.",
}

const headingClass =
  "text-2xl leading-tight font-extrabold tracking-tight text-balance mobile-xl:text-[1.75rem] tablet:text-4xl tablet-landscape:text-[2.75rem] desktop:text-5xl desktop-lg:text-[3.5rem]"
const itemHeadingClass =
  "text-lg leading-tight font-extrabold tracking-tight text-balance sm:text-xl desktop:text-[1.625rem]"
const bodyClass = "text-base/7 sm:text-lg/8"
const introClass = `mt-3 max-w-3xl text-pretty ${bodyClass}`
const cardGridClass =
  "grid gap-4 tablet:grid-cols-2 tablet:gap-5 tablet-landscape:grid-cols-3 desktop:gap-x-8 desktop:gap-y-9"
const iconTileClass =
  "flex shrink-0 items-center justify-center rounded-xl bg-deep-navy-black text-solar-orange"

export default function WorkPage() {
  return (
    <HomepageTrailProgress className={`${trail.page} ${work.trail}`}>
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

      <div>
        <HomepageTrailTurn className={`${work.turn} ${work.trailStart}`} />
        <section aria-labelledby="engineering-capabilities">
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${work.readingLane}`}
          >
            <h2
              id="engineering-capabilities"
              tabIndex={-1}
              className={`${headingClass} scroll-mt-8 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring desktop:mx-3`}
            >
              Engineering <span className={work.accent}>capabilities</span>
            </h2>
            <p className={`${introClass} text-foreground desktop:mx-3`}>
              My work spans the engineering disciplines needed to take a product
              from an idea into a reliable system that serves real users.
            </p>
          </div>
          <HomepageTrailTurn
            className={`${work.turn} ${work.cardLane} ${work.gridTurn} ${work.capabilitiesTurn} ${work.reverseTurn}`}
          />
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${work.cardLane} ${cardGridClass}`}
          >
            {capabilities.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className={`${work.capabilityCard} min-w-0 rounded-2xl border p-4 mobile-xl:p-5 desktop:min-h-88 desktop:rounded-[1.75rem] desktop:px-8 desktop:pt-5 desktop:pb-6`}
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
                <h3 className={`${itemHeadingClass} mt-3 desktop:mt-2.5`}>
                  {title}
                </h3>
                <p className={`${bodyClass} mt-2 text-foreground`}>
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>
        <HomepageTrailTurn className={`${work.turn} ${work.cardLane}`} />

        <section
          aria-labelledby="delivery-heading"
          className={`${work.delivery} text-white`}
        >
          <div className="site-content">
            <div
              data-trail-part="rail"
              className={`${trail.rail} ${work.readingLane} ${work.deliveryLead}`}
            >
              <h2
                id="delivery-heading"
                className={`${headingClass} desktop:mx-3`}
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
            <HomepageTrailTurn
              className={`${work.turn} ${work.deliveryLane} ${work.gridTurn} ${work.reverseTurn}`}
            />
            <ol
              data-trail-part="rail"
              className={`${trail.rail} ${work.deliveryLane} ${work.deliveryTail} ${work.deliverySteps} grid tablet:grid-cols-2 desktop-md:grid-cols-4`}
            >
              {deliverySteps.map(({ title, description, icon: Icon }) => (
                <li
                  key={title}
                  className={`${work.deliveryStep} min-w-0 rounded-2xl border p-4 tablet:p-5 desktop:min-h-72 desktop:rounded-[1.75rem] desktop:px-7 desktop:py-5`}
                >
                  <Icon
                    aria-hidden="true"
                    className="size-8 text-solar-orange tablet:size-10 desktop:size-14"
                    strokeWidth={1.75}
                  />
                  <h3 className={`${itemHeadingClass} mt-3 desktop:mt-2`}>
                    {title}
                  </h3>
                  <p className={`${bodyClass} mt-2 text-white`}>
                    {description}
                  </p>
                  <span aria-hidden="true" className={work.deliveryConnector} />
                </li>
              ))}
            </ol>
          </div>
        </section>
        <HomepageTrailTurn className={`${work.turn} ${work.deliveryLane}`} />

        <section
          aria-labelledby="stack-heading"
          className="pb-(--site-section-padding)"
        >
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${work.readingLane}`}
          >
            <h2 id="stack-heading" className={`${headingClass} desktop:mx-3`}>
              Technical <span className={work.accent}>stack</span>
            </h2>
            <p className={`${introClass} text-foreground desktop:mx-3`}>
              I work across the frontend, backend, AI and data layers,
              infrastructure and security. I choose tools that fit the product
              and the requirements of the system.
            </p>
          </div>
          <HomepageTrailTurn
            className={`${work.turn} ${work.cardLane} ${work.gridTurn} ${work.reverseTurn}`}
          />
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${work.cardLane} ${work.stackTail} ${cardGridClass}`}
          >
            {technologyGroups.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className={`${work.stackCard} min-w-0 rounded-2xl border p-4 mobile-xl:p-5 desktop:rounded-[1.75rem] desktop:px-7 desktop:pt-4 desktop:pb-5`}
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
                  <h3 className={itemHeadingClass}>{title}</h3>
                </div>
                <p className={`${bodyClass} mt-3 text-foreground desktop:mt-4`}>
                  {description}
                </p>
              </article>
            ))}
          </div>
        </section>
        <HomepageTrailTurn className={`${work.turn} ${work.cardLane}`} />

        <section
          aria-labelledby="past-employers"
          className={`${work.employers} pt-(--site-section-padding)`}
        >
          <div
            data-trail-part="rail"
            className={`${trail.rail} ${work.readingLane} ${work.employerLead}`}
          >
            <h2
              id="past-employers"
              className={`${headingClass} scroll-mt-8 desktop:mx-4`}
            >
              Past <span className={work.accent}>employers</span>
            </h2>
          </div>
          <HomepageTrailTurn
            className={`${work.turn} ${work.employerLane} ${work.employerTurn} ${work.reverseTurn}`}
          />
          <ul
            data-trail-part="rail"
            className={`${trail.rail} ${work.employerLane} divide-y divide-midnight-navy/15 pl-7 tablet:pl-9 desktop:pl-24`}
          >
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
                  className={`${work.employerRow} grid gap-3 py-4 tablet:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] tablet:gap-6 tablet:py-5 desktop:grid-cols-[minmax(0,39%)_minmax(0,1fr)] desktop:items-start desktop:gap-0 desktop:py-3`}
                >
                  <div>
                    <h3 className={itemHeadingClass}>{name}</h3>
                    {role && (
                      <p className="mt-1 text-sm/6 font-semibold sm:text-base/6">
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
                    <p className={`${bodyClass} max-w-2xl text-foreground`}>
                      {description}
                    </p>
                  </div>
                </li>
              )
            )}
          </ul>
        </section>
        <HomepageTrailTurn
          className={`${work.turn} ${work.employerLane} ${work.trailEnd}`}
        />
      </div>

      <section
        aria-labelledby="engineering-writing-heading"
        className={`${hero.surface} ${hero.reversed}`}
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content pt-16 pb-12 text-center mobile-xl:pt-20 mobile-xl:pb-14 tablet:pt-24 tablet:pb-20 tablet-landscape:pt-32">
          <h2 id="engineering-writing-heading" className={headingClass}>
            Engineering <span className={hero.accent}>writing</span>
          </h2>
          <p
            className={`${bodyClass} mx-auto mt-4 max-w-2xl text-pretty text-cool-silver`}
          >
            The blog is where I document the product and engineering decisions
            behind my work, including the problems I encounter, architectural
            trade-offs, implementation details and what I learn along the way.
          </p>
          <p
            className={`${bodyClass} mx-auto mt-3 max-w-2xl text-pretty text-cool-silver`}
          >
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
    </HomepageTrailProgress>
  )
}
