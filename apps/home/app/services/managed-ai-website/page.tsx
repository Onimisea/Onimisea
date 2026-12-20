import { LinkButton } from "@workspace/ui/components/button"
import { Check, Plus } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"

import hero from "../../hero.module.css"
import {
  controls,
  demoQuestions,
  faq,
  included,
  monthlyPrice,
  setupPrice,
  workflow,
} from "./copy"

const titleClass =
  "text-3xl leading-tight font-bold tracking-tight text-balance sm:text-4xl xl:text-5xl"
const textClass = "text-base/7 text-pretty text-muted-foreground sm:text-lg/8"
const anchorClass =
  "scroll-mt-8 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"

export const metadata: Metadata = {
  title: "Managed AI Website for Home Services | Onimisea",
  description: `A website that answers questions by voice or text, qualifies leads and books estimates on your calendar. ${setupPrice} setup, ${monthlyPrice}/month.`,
}

type Question = { question: string; answer: string }

function Questions({ items }: { items: readonly Question[] }) {
  return (
    <div className="grid gap-2.5">
      {items.map(({ question, answer }) => (
        <details
          key={question}
          className="group rounded-2xl border border-midnight-navy/15 bg-white"
        >
          <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[1.25rem_minmax(0,1fr)_1.25rem] items-center gap-2 rounded-2xl px-3 py-3 text-center font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-5 lg:flex lg:justify-between lg:gap-4 lg:text-left [&::-webkit-details-marker]:hidden">
            <span className="col-start-2">{question}</span>
            <Plus
              aria-hidden="true"
              className="size-5 shrink-0 text-muted-foreground group-open:rotate-45"
            />
          </summary>
          <p className="px-4 pb-4 text-base/7 text-muted-foreground sm:px-5">
            {answer}
          </p>
        </details>
      ))}
    </div>
  )
}

export default function ManagedAIWebsitePage() {
  return (
    <>
      <section className={hero.surface} aria-labelledby="service-heading">
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content grid items-center gap-8 pt-10 pb-20 text-center mobile-xl:gap-10 mobile-xl:pt-14 md:pt-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.06fr)] lg:pt-20 lg:pb-28 lg:text-left xl:gap-16 xl:pb-32">
          <div className="mx-auto max-w-2xl lg:mx-0">
            <p className={`${hero.warm} text-sm font-bold sm:text-base`}>
              Managed AI Website for home-service businesses
            </p>
            <h1
              id="service-heading"
              className="mt-4 text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.08] font-bold tracking-tight text-balance lg:text-[clamp(2rem,5vw,4rem)]"
            >
              Your website books the estimate{" "}
              <span className={hero.accent}>while you’re on the job.</span>
            </h1>
            <p className="mt-5 text-base/7 text-pretty text-cool-silver sm:text-lg/8">
              Onimisea builds your website and gives it a voice. Visitors ask a
              question, get a straight answer, and book an estimate on your
              calendar. You get the lead in your inbox.
            </p>
            <p className="mt-4 text-base font-bold text-white sm:text-lg">
              {setupPrice} to set up. {monthlyPrice} a month.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
              <LinkButton
                href="#assistant-demo"
                size="lg"
                className="min-h-11 max-w-full px-5 font-bold whitespace-normal"
              >
                See the assistant demo
              </LinkButton>
              <LinkButton
                href="#pricing"
                variant="outline-brand"
                size="lg"
                className="min-h-11 px-5"
              >
                See pricing
              </LinkButton>
            </div>
          </div>
          <div
            className={`${hero.frame} relative mx-auto w-full max-w-2xl rounded-2xl sm:rounded-3xl xl:rounded-[2rem]`}
          >
            <Image
              src="/images/managed-services/alder-plumbing-voice-booking-futuristic.webp"
              alt="Alder Plumbing website mockup with a voice assistant confirming an estimate booking"
              width={1448}
              height={1086}
              sizes="(min-width: 100rem) 42rem, (min-width: 64rem) 45vw, (min-width: 46.67rem) 42rem, 90vw"
              preload
              className="relative z-10 h-auto w-full rounded-[inherit]"
            />
          </div>
        </div>
      </section>

      <div className="grid gap-12 py-10 text-center max-lg:mx-auto max-lg:w-full max-lg:max-w-2xl mobile-xl:gap-16 mobile-xl:py-12 md:gap-20 md:py-16 lg:gap-24 lg:py-20 lg:text-left">
        <section
          aria-labelledby="assistant-demo"
          className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16"
        >
          <div>
            <h2
              id="assistant-demo"
              tabIndex={-1}
              className={`${titleClass} ${anchorClass}`}
            >
              How the assistant answers
            </h2>
            <p className={`${textClass} mt-4`}>
              Open a sample question to see how the assistant would respond.
            </p>
            <nav
              aria-label="On this page"
              className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-1 lg:justify-start"
            >
              {[
                { href: "#how-it-works", label: "How it works" },
                { href: "#pricing", label: "Pricing" },
                { href: "#faq", label: "FAQ" },
              ].map(({ href, label }) => (
                <a
                  key={href}
                  href={href}
                  className="inline-flex min-h-11 items-center rounded-sm font-bold hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <Questions items={demoQuestions} />
        </section>

        <section
          aria-labelledby="problem-heading"
          className="grid gap-8 rounded-3xl bg-cool-silver/40 p-5 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10"
        >
          <div>
            <h2 id="problem-heading" className={titleClass}>
              You paid for the click. The form lost the customer.
            </h2>
            <div className={`${textClass} mt-4 grid gap-3`}>
              <p>
                It’s 9:40 p.m. A homeowner’s AC just quit. They tap your site
                and find a contact form and a promise that you’ll get back to
                them.
              </p>
              <p>
                They want to know if you cover their area, whether you can come
                tomorrow and what happens next. So they open the next result.
              </p>
              <p>
                By the time you check your phone, they’ve booked someone else.
                You paid for that visit through ads, SEO or years of reputation.
              </p>
            </div>
          </div>
          <div>
            <h2 className={titleClass}>Give your website a voice.</h2>
            <p className={`${textClass} mt-4`}>
              Onimisea builds your website and puts an assistant on it. Visitors
              ask about your business by voice or text. The assistant finds out
              what they need and books them onto your calendar.
            </p>
            <p className={`${textClass} mt-3 font-bold text-foreground`}>
              You open your inbox and see the job.
            </p>
          </div>
        </section>

        <section aria-labelledby="how-it-works">
          <h2
            id="how-it-works"
            tabIndex={-1}
            className={`${titleClass} ${anchorClass}`}
          >
            From question to booked estimate in four steps
          </h2>
          <ol className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
            {workflow.map(({ title, description }, index) => (
              <li
                key={title}
                className="rounded-2xl border border-midnight-navy/15 p-5 sm:p-6"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-midnight-navy font-heading font-bold text-primary-hover"
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-2 text-base/7 text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-label="What’s included and how you stay in control"
          className="grid gap-8 lg:grid-cols-2 lg:gap-12"
        >
          <div className="sm:px-4 lg:py-7 lg:pl-0">
            <h2 className={titleClass}>What’s included</h2>
            <ul className="mt-5 grid gap-3 text-base/7 text-muted-foreground">
              {included.map((item) => (
                <li key={item} className="lg:flex lg:gap-3">
                  <Check
                    aria-hidden="true"
                    className="inline size-5 shrink-0 align-middle text-foreground max-lg:mr-2 lg:mt-1"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl bg-midnight-navy p-5 text-white sm:p-8">
            <h2 className={`${titleClass} sm:text-3xl xl:text-4xl`}>
              It says what you approved.
            </h2>
            <ul className="mt-5 grid gap-3 text-base/7 text-cool-silver">
              {controls.map((item) => (
                <li key={item} className="lg:flex lg:gap-3">
                  <Check
                    aria-hidden="true"
                    className="inline size-5 shrink-0 align-middle text-primary-hover max-lg:mr-2 lg:mt-1"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          aria-labelledby="founder-heading"
          className="mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:gap-14"
        >
          <div
            className={`${hero.frame} relative mx-auto w-full max-w-64 rounded-3xl lg:max-w-none`}
          >
            <Image
              src="/images/about/ahmed-portrait-direct.png"
              alt="Ahmed Tijani"
              width={1122}
              height={1402}
              sizes="(min-width: 1024px) 288px, 256px"
              className="relative z-10 h-auto w-full rounded-[inherit]"
            />
          </div>
          <div>
            <h2 id="founder-heading" className={titleClass}>
              You work directly with me
            </h2>
            <p className={`${textClass} mt-4`}>
              I’m Ahmed Tijani, a full-stack engineer with 7+ years of building
              production software. At one fintech I was the only engineer on a
              product that grew from zero to 6,700+ users.
            </p>
            <p className={`${textClass} mt-3`}>
              I build your website, set up the assistant and run it after
              launch.
            </p>
            <p className={`${textClass} mt-3`}>
              I work remotely from Nigeria. Everything is fixed-price, written
              down and delivered with clear updates, and we schedule calls
              around your day.
            </p>
          </div>
        </section>

        <section aria-labelledby="pricing">
          <h2
            id="pricing"
            tabIndex={-1}
            className={`${titleClass} ${anchorClass}`}
          >
            Simple pricing
          </h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-2 lg:gap-6">
            <article className="rounded-3xl border border-midnight-navy/15 p-5 sm:p-8">
              <h3 className="text-lg font-bold">One-time setup</h3>
              <p className="mt-2 font-heading text-4xl font-bold tracking-tight sm:text-5xl">
                {setupPrice}
              </p>
              <p className="mt-4 text-base/7 text-muted-foreground sm:text-lg/8">
                Your SEO-optimised website, the assistant, your approved
                answers, calendar and CRM connection, testing and onboarding.
              </p>
            </article>
            <article className="rounded-3xl bg-midnight-navy p-5 text-white sm:p-8">
              <h3 className="text-lg font-bold">Ongoing management</h3>
              <p className="mt-2 font-heading text-4xl font-bold tracking-tight text-primary-hover sm:text-5xl">
                {monthlyPrice}{" "}
                <span className="font-sans text-base font-semibold tracking-normal text-cool-silver">
                  per month
                </span>
              </p>
              <p className="mt-4 text-base/7 text-cool-silver sm:text-lg/8">
                Hosting, monitoring, updates, voice and text chat, email support
                and a monthly performance report.
              </p>
            </article>
          </div>
        </section>

        <section
          aria-labelledby="start-heading"
          className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16"
        >
          <div>
            <h2 id="start-heading" className={titleClass}>
              How to start
            </h2>
            <p className={`${textClass} mt-4`}>
              In 20 minutes we look at how enquiries reach you today and whether
              the service fits your business.
            </p>
          </div>
          <ol className="grid list-inside list-decimal gap-3 text-base/7 text-muted-foreground marker:font-bold marker:text-foreground sm:text-lg/8 lg:list-outside lg:pl-6">
            <li>
              <strong className="text-foreground">
                Start with a 20-minute discovery call.
              </strong>
            </li>
            <li>
              <strong className="text-foreground">
                We send a fixed proposal
              </strong>{" "}
              with the scope, the price and a launch date.
            </li>
            <li>
              <strong className="text-foreground">We build it.</strong> We set
              up the site and assistant, test them with you and launch on the
              agreed date.
            </li>
          </ol>
        </section>

        <section aria-labelledby="faq" className="mx-auto w-full max-w-3xl">
          <h2
            id="faq"
            tabIndex={-1}
            className={`${titleClass} ${anchorClass} mb-6`}
          >
            FAQ
          </h2>
          <Questions items={faq} />
        </section>
      </div>

      <section
        className={`${hero.surface} ${hero.reversed}`}
        aria-labelledby="final-heading"
      >
        <div aria-hidden="true" className={hero.trails} />
        <div className="site-content pt-20 pb-14 text-center md:pt-24 md:pb-20 lg:pt-32">
          <h2 id="final-heading" className={titleClass}>
            Your next customer is on your website{" "}
            <span className={hero.accent}>tonight.</span>
          </h2>
          <p className="mt-4 text-base/7 text-cool-silver sm:text-lg/8">
            Find out what happens when they can ask a question and get an
            answer.
          </p>
          <LinkButton
            href="#assistant-demo"
            variant="outline-brand"
            size="lg"
            className="mt-6 min-h-11 px-5"
          >
            See the assistant demo
          </LinkButton>
        </div>
      </section>
    </>
  )
}
