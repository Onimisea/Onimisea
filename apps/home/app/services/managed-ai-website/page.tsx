import { AskSeraButton } from "@/components/hero-actions"
import { JsonLd } from "@/components/json-ld"
import { SiteLinkButton } from "@/components/site-link-button"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import { Card } from "@workspace/ui/components/card"
import { pageMetadata } from "@/lib/page-metadata"
import { offer } from "@/lib/site"
import {
  serviceBreadcrumbs,
  serviceStructuredData,
} from "@/lib/structured-data"
import type { Metadata } from "next"
import Image from "next/image"

import hero from "../../hero.module.css"
import {
  controls,
  faq,
  included,
  monthlyPrice,
  setupPrice,
  startSteps,
  workflow,
} from "./copy"
import styles from "./service.module.css"

const anchorClass =
  "scroll-mt-8 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
const priceAmountClass =
  "font-heading text-[clamp(2.75rem,5.5vw,4.25rem)] leading-none font-extrabold tracking-tight tabular-nums"
const priceCadenceClass = "site-body-copy font-semibold text-cool-silver"
const faqColumnBreak = Math.ceil(faq.length / 2)

export const metadata: Metadata = pageMetadata({
  path: "/services/managed-ai-website",
  title: `${offer.name} for Home Services | Onimisea`,
  description: `Websites optimized for Google and AI search with voice appointment booking. ${setupPrice} setup, ${monthlyPrice}/month.`,
})

type Question = { question: string; answer: string }

function Questions({ items }: { items: readonly Question[] }) {
  return (
    <div className="min-w-0">
      {items.map(({ question, answer }) => (
        <AccordionItem key={question} id={question}>
          <AccordionTrigger className="site-body-copy text-pretty">
            <span>{question}</span>
          </AccordionTrigger>
          <AccordionContent>
            <p className="pr-8 pb-4 site-body-copy text-pretty text-muted-foreground">
              {answer}
            </p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </div>
  )
}

export default function ManagedAIWebsitePage() {
  return (
    <div
      data-scroll-gutter=""
      className="grid gap-y-(--section-gap) site-section-spacing max-md:[--scroll-trail-gutter:left]"
    >
      <JsonLd data={serviceStructuredData} />
      <JsonLd data={serviceBreadcrumbs} />
      <section
        data-scroll-gutter=""
        className={`${hero.surface} max-md:[--scroll-trail-gutter:right]`}
        aria-labelledby="service-heading"
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content grid items-center gap-8 pt-10 pb-20 text-center mobile-xl:gap-10 mobile-xl:pt-14 md:pt-20 md:pb-24 lg:grid-cols-2 lg:pt-24 lg:text-left xl:gap-16 xl:pt-28">
          <div data-scroll-content="" className="mx-auto max-w-2xl lg:mx-0">
            <p className={`${hero.warm} site-supporting-copy font-semibold`}>
              {offer.name} for home-service businesses
            </p>
            <h1 id="service-heading" className="mt-4 site-hero-heading">
              Let homeowners schedule a visit{" "}
              <span className={hero.accent}>
                before they call someone else.
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-[60ch] site-lead-copy text-pretty text-cool-silver lg:mx-0">
              Whether we improve your existing website or build you a new one,
              we optimize it for Google and AI search. That helps more local
              homeowners find you when they need your services and schedule a
              visit while you’re on a job. Homeowners can speak with your
              website’s voice assistant and book a visit, day or night.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              <SiteLinkButton
                href="#how-it-works"
                variant="brand"
                size="lg"
                className="min-h-11 max-w-full px-5 font-bold whitespace-normal"
              >
                See how it helps your business
              </SiteLinkButton>
              <SiteLinkButton
                href="#pricing"
                variant="outline-brand"
                size="lg"
                className="min-h-11 px-5"
              >
                See pricing
              </SiteLinkButton>
            </div>
          </div>
          <div
            data-scroll-content=""
            className={`${hero.frame} relative mx-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl xl:rounded-[2rem]`}
          >
            <Image
              src="/images/managed-services/visit-confirmation.webp"
              alt="A homeowner has a visit scheduled for Tuesday at 10 a.m."
              width={1448}
              height={1086}
              sizes="(min-width: 100rem) 42rem, (min-width: 64rem) 44vw, (min-width: 46.67rem) 42rem, 90vw"
              loading="eager"
              fetchPriority="high"
              className="relative z-10 h-auto w-full rounded-[inherit]"
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="problem-heading"
        data-scroll-gutter=""
        className={`${styles.fullBleed} max-md:[--scroll-trail-gutter:right]`}
      >
        <div className="site-content grid gap-y-6 py-(--site-section-padding) md:grid-cols-2 md:gap-y-5 md:px-[1.5%]">
          <div className="grid content-start gap-y-4 md:row-span-2 md:grid-rows-subgrid md:gap-y-5 md:border-r md:border-solar-orange/70 md:pr-[clamp(1.5rem,4vw,4rem)]">
            <h2 id="problem-heading" className="site-section-heading">
              <span className="md:block">You’re on a job.</span> They’re on your
              website.
            </h2>
            <p className="site-body-copy text-pretty">
              A homeowner needs a repair this week. They want to know if you
              take that kind of job, work in their neighborhood, and can come
              soon. If they have to wait for a callback to find out, they may
              move on before you finish your current job.
            </p>
          </div>
          <div className="grid content-start gap-y-4 border-t border-solar-orange/70 pt-6 md:row-span-2 md:grid-rows-subgrid md:gap-y-5 md:border-t-0 md:pt-0 md:pl-[clamp(1.5rem,4vw,4rem)]">
            <h2 className={`site-section-heading ${styles.accent} self-end`}>
              Give them a reason to book with you.
            </h2>
            <p className="site-body-copy text-pretty">
              When homeowners know you can help and see a way to schedule a
              visit, they can choose you while they’re still looking. Your team
              can finish the job in front of them and pick up with the details
              already in hand.
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="how-it-works"
        className={`${styles.darkBand} ${styles.workflow}`}
      >
        <div className={`${styles.darkContent} site-content md:px-[2%]`}>
          <div data-scroll-gutter="" className="[--scroll-trail-gutter:left]">
            <h2
              id="how-it-works"
              tabIndex={-1}
              className={`site-section-heading ${anchorClass} max-w-[25ch]`}
            >
              From a website visit to a job worth your time.
            </h2>
            <p className="mt-3 max-w-[65ch] site-body-copy text-pretty text-cool-silver">
              Give homeowners a clear next step at each point, from deciding
              whether you’re a fit to getting ready for the visit.
            </p>
          </div>
          <ol
            data-scroll-trail-guide=""
            role="list"
            className={`${styles.workflowSteps} relative mt-4 md:mx-auto md:mt-3 md:w-[88%]`}
          >
            {workflow.map(({ icon: Icon, title, description }) => (
              <li
                key={title}
                data-scroll-layout=""
                className={styles.workflowStep}
              >
                <span
                  aria-hidden="true"
                  data-scroll-trail-stop=""
                  className={styles.workflowDot}
                />
                <div
                  data-scroll-content=""
                  className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3 md:gap-5 lg:gap-7"
                >
                  <div className="border-r border-solar-orange/70 py-1 pr-3 md:pr-5 lg:pr-7">
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.65}
                      className="size-7 text-solar-orange md:size-10 lg:size-12"
                    />
                  </div>
                  <div>
                    <h3 className="site-item-heading">{title}</h3>
                    <p className="mt-2 max-w-[66ch] site-body-copy text-pretty text-cool-silver">
                      {description}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div aria-hidden="true" className={styles.sectionWave} />
      </section>

      <section aria-labelledby="included-heading" className={styles.fullBleed}>
        <div className="site-content py-(--site-section-padding)">
          <h2 id="included-heading" className="site-section-heading">
            What this does for your business.
          </h2>
          <ul
            role="list"
            className={`${styles.benefitsGrid} mt-5 grid gap-4 md:mt-7 md:grid-cols-2 md:gap-6 lg:grid-cols-12 lg:gap-8`}
          >
            {included.map(({ icon: Icon, title, description }) => (
              <Card
                as="li"
                data-scroll-content=""
                key={title}
                className={`${styles.benefitCard} min-w-0 p-5 md:p-6 xl:rounded-[1.75rem] xl:p-8`}
              >
                <div className="grid size-11 place-items-center rounded-xl bg-deep-navy-black text-solar-orange md:size-12">
                  <Icon
                    aria-hidden="true"
                    className="size-6"
                    strokeWidth={1.75}
                  />
                </div>
                <h3 className="mt-4 site-item-heading text-balance">{title}</h3>
                <p className="mt-2 site-body-copy text-pretty text-muted-foreground">
                  {description}
                </p>
              </Card>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="controls-heading" className={styles.fullBleed}>
        <div className="site-content py-(--site-section-padding)">
          <h2 id="controls-heading" className="site-section-heading">
            Every visit starts with{" "}
            <span className={styles.accent}>the expectations you set.</span>
          </h2>
          <ul
            role="list"
            className="mt-5 grid site-body-copy text-pretty md:mt-7 md:grid-cols-2"
          >
            {controls.map((item) => (
              <li
                key={item}
                className="border-midnight-navy/20 py-4 not-last:border-b md:px-[clamp(1rem,4vw,4rem)] md:py-5 md:odd:border-r md:nth-[-n+2]:pt-0 md:nth-last-2:border-b-0"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        aria-labelledby="pricing"
        className={`${styles.darkBand} ${styles.pricing}`}
      >
        <div className={`${styles.darkContent} site-content md:px-[1%]`}>
          <h2
            id="pricing"
            tabIndex={-1}
            className={`site-section-heading ${anchorClass}`}
          >
            Simple pricing.
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2 md:gap-0">
            <div className="md:pr-[clamp(1.5rem,4vw,4rem)]">
              <h3 className="site-item-heading">One-time setup</h3>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={priceAmountClass}>{setupPrice}</span>{" "}
                <span className={priceCadenceClass}>paid once</span>
              </p>
              <p className="mt-3 max-w-[65ch] site-body-copy text-pretty text-cool-silver">
                Setup includes optimization for Google and AI search, whether we
                update your existing website or build a new one on your domain.
                If we miss the launch date agreed in writing, you get your setup
                fee back.
              </p>
            </div>
            <div className="border-t border-cool-silver/40 pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-[clamp(1.5rem,4vw,4rem)]">
              <h3 className="site-item-heading">Ongoing management</h3>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className={`${priceAmountClass} ${hero.accent}`}>
                  {monthlyPrice}
                </span>{" "}
                <span className={priceCadenceClass}>per month</span>
              </p>
              <p className="mt-3 max-w-[65ch] site-body-copy text-pretty text-cool-silver">
                Take website upkeep off your plate and have someone to turn to
                when things change. Ongoing management includes technical SEO,
                on-page optimisation, local SEO, AI search optimisation and
                performance monitoring. Each month, see which inquiries fit your
                business and how many turned into scheduled visits.
              </p>
            </div>
          </div>
          <p className="mt-8 site-supporting-copy text-pretty text-cool-silver">
            Your written proposal confirms the applicable rates, what’s included
            and any additional charges before you pay.
          </p>
          <p className="mt-3 site-supporting-copy text-pretty text-cool-silver">
            Divide the current {monthlyPrice} monthly management fee by what a
            typical job earns after direct costs. Round up to see how many extra
            jobs would cover the current monthly fee. Factor in setup
            separately.
          </p>
        </div>
        <div
          aria-hidden="true"
          className={`${styles.sectionWave} ${styles.pricingWave}`}
        />
      </section>

      <div className={styles.fullBleed}>
        <div className="site-content grid gap-y-(--section-gap) py-(--site-section-padding)">
          <section aria-labelledby="start-heading">
            <div className="grid items-center gap-3 md:grid-cols-2 md:gap-6 lg:gap-8">
              <h2 id="start-heading" className="site-section-heading">
                How to start.
              </h2>
              <p className="site-body-copy text-pretty md:pl-6 lg:pl-8">
                Bring your website link if you have one, an example of a job
                you’d like more of, and a question homeowners often ask before
                they book.
              </p>
            </div>
            <ol
              role="list"
              className="mt-6 grid gap-5 md:mt-8 md:grid-cols-2 md:gap-[clamp(1.5rem,4vw,4rem)]"
            >
              {startSteps.map(({ title, description }, index) => (
                <li key={title}>
                  <div
                    aria-hidden="true"
                    className="flex items-center gap-3 font-heading site-item-heading text-[color:color-mix(in_srgb,var(--color-solar-orange)_65%,var(--color-midnight-navy))] tabular-nums after:h-px after:flex-1 after:bg-solar-orange"
                  >
                    0{index + 1}
                  </div>
                  <h3 className="mt-2 site-item-heading">{title}</h3>
                  <p className="mt-2 site-body-copy text-pretty">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="faq">
            <h2
              id="faq"
              tabIndex={-1}
              className={`site-section-heading ${anchorClass} mb-4 md:mb-5`}
            >
              FAQ.
            </h2>
            {/* Without JavaScript the panels cannot open, so show them all. */}
            <noscript>
              {/* Tailwind hides [hidden] with a layered !important, so match its layer. */}
              <style>{`@layer base{[data-slot="accordion-content"][hidden]{display:block!important;height:auto!important}}`}</style>
            </noscript>
            <Accordion>
              <div className="grid md:grid-cols-2 md:gap-[clamp(2rem,5.5vw,5rem)]">
                <Questions items={faq.slice(0, faqColumnBreak)} />
                <Questions items={faq.slice(faqColumnBreak)} />
              </div>
            </Accordion>
          </section>
        </div>
      </div>

      <section
        id="ask-sera"
        className={`${hero.surface} ${hero.reversed}`}
        aria-labelledby="final-heading"
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content pt-20 pb-14 text-center md:pt-24 md:pb-20 lg:pt-36 lg:pb-24">
          <h2 id="final-heading" className="site-section-heading">
            See where you could{" "}
            <span className={hero.accent}>win more work.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-2xl site-body-copy text-pretty text-cool-silver">
            Select Ask Sera to speak with our browser voice assistant about what this service costs, how it
            works with your current website or booking system, or a question
            your customers ask before they book.
          </p>
          <p className="mx-auto mt-3 max-w-2xl site-body-copy text-pretty text-cool-silver">
            You can also book a 30-minute call with Ahmed. You’ll pick
            a time shown in your time zone and check it with your email address
            before it’s booked.
          </p>
          <blockquote className="mt-3 site-body-copy text-pretty text-white">
            “Do you serve my ZIP code, and can I schedule a visit next week?”
          </blockquote>
          <AskSeraButton variant="outline-brand" className="mt-6 px-5" />
        </div>
      </section>
    </div>
  )
}
