import hero from "@/app/hero.module.css"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { SiteLinkButton } from "./site-link-button"

export function PageHero({
  headingId,
  title,
  subtitle,
  description,
  descriptionClassName,
  action,
}: {
  headingId: string
  title: ReactNode
  subtitle?: string
  description: ReactNode
  descriptionClassName?: string
  action: { href: string; label: string }
}) {
  return (
    <section className={hero.surface} aria-labelledby={headingId}>
      <div aria-hidden="true" className={hero.trails} />
      <div className="site-content pt-10 pb-16 text-center mobile-xl:pt-14 md:pt-16 md:pb-20 lg:pt-20 lg:pb-24 xl:pb-28">
        <h1 id={headingId} className="site-hero-heading">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-xl font-semibold text-balance sm:text-2xl">
            {subtitle}
          </p>
        )}
        <p
          className={cn(
            "mx-auto mt-4 max-w-2xl site-lead-copy text-pretty text-cool-silver",
            descriptionClassName
          )}
        >
          {description}
        </p>
        <SiteLinkButton
          href={action.href}
          variant="outline-brand"
          size="lg"
          className="mt-7 min-h-11 max-w-full px-5 whitespace-normal"
        >
          {action.label}
        </SiteLinkButton>
      </div>
    </section>
  )
}
