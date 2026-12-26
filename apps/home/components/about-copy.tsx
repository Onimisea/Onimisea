import hero from "@/app/hero.module.css"

import { SiteLinkButton } from "./site-link-button"

export function AboutCopy() {
  return (
    <div className="w-full max-w-2xl max-lg:justify-self-center">
      <h2
        id="about-heading"
        className="site-hero-heading [--site-hero-desktop-size:clamp(2.4rem,4vw,4rem)]"
      >
        About <span className={hero.accent}>Onimisea</span>
      </h2>
      <p className="mt-6 site-lead-copy text-muted-foreground lg:text-justify">
        I’m Ahmed Tijani, a software and AI engineer who solves difficult
        problems and creates practical solutions for businesses and startups.
        For over 7 years, I’ve helped turn ideas into products people can use.
      </p>
      <p className="mt-4 site-lead-copy text-muted-foreground lg:text-justify">
        I founded Onimisera, an adaptive learning platform that builds a mastery
        profile for each student. Its engine uses their answers to identify
        where and why they struggle, then adapts explanations and practice to
        those gaps using their own study materials. The MVP is complete, and
        1,393 students joined the waitlist in eight days.
      </p>
      <p className="mt-4 site-lead-copy text-muted-foreground lg:text-justify">
        I co-founded WeFit to help people understand how their health, habits,
        work and relationships shape one another. We’re building a whole-person
        platform that connects physical health and mental wellbeing with
        personal growth and the goals people want to pursue. The aim is to help
        each person see where a change could make the biggest difference in
        their life. Our first product, WeFit Prevent, launches in January.
      </p>
      <SiteLinkButton
        href="/work"
        variant="brand"
        size="lg"
        className="mt-8 min-h-11 hover:border-solar-orange hover:text-solar-orange focus:border-solar-orange focus:text-solar-orange"
      >
        My Engineering Work
      </SiteLinkButton>
    </div>
  )
}
