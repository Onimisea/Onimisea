import hero from "@/app/hero.module.css"
import { LinkButton } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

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
        <h1
          id={headingId}
          className="text-[clamp(1.75rem,7.5vw,3rem)] leading-[1.08] font-bold tracking-tight text-balance lg:text-[clamp(2.125rem,6vw,4.5rem)]"
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-4 text-xl font-semibold text-balance sm:text-2xl">
            {subtitle}
          </p>
        )}
        <p
          className={cn(
            "mx-auto mt-4 max-w-2xl text-base/7 text-pretty text-cool-silver sm:text-xl/8",
            descriptionClassName
          )}
        >
          {description}
        </p>
        <LinkButton
          href={action.href}
          variant="outline-brand"
          size="lg"
          className="mt-7 min-h-11 max-w-full px-5 whitespace-normal"
        >
          {action.label}
        </LinkButton>
      </div>
    </section>
  )
}
