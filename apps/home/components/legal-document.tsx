import hero from "@/app/hero.module.css"
import { PageHero } from "@/components/page-hero"
import { LegalContents } from "@/components/legal-contents"
import type { ReactNode } from "react"

export type LegalSection = {
  id: string
  title: string
  content: ReactNode
}

export function LegalDocument({
  title,
  titleAccent,
  readLabel,
  lastUpdated,
  updatedDateTime,
  sections,
}: {
  title: string
  titleAccent: string
  readLabel: string
  lastUpdated: string
  updatedDateTime: string
  sections: readonly [LegalSection, ...LegalSection[]]
}) {
  return (
    <LegalContents
      items={sections.map(({ id, title }) => ({ id, title }))}
      hero={
        <PageHero
          headingId="legal-heading"
          title={
            <>
              {title} <span className={hero.accent}>{titleAccent}</span>
            </>
          }
          description={
            <>
              Last updated <time dateTime={updatedDateTime}>{lastUpdated}</time>
            </>
          }
          action={{ href: `#${sections[0].id}`, label: readLabel }}
        />
      }
    >
      <div className="grid min-w-0 gap-10 sm:gap-12 md:gap-14">
        {sections.map(({ id, title, content }) => (
          <section
            key={id}
            aria-labelledby={id}
            data-scroll-content=""
            className="min-w-0 space-y-4"
          >
            <h2
              id={id}
              tabIndex={-1}
              className="scroll-mt-8 rounded-sm text-2xl leading-tight font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:text-3xl"
            >
              {title}
            </h2>
            <div className="space-y-4 site-body-copy text-muted-foreground [&_a]:rounded-sm [&_a]:font-bold [&_a]:text-foreground [&_a]:transition-colors [&_a]:duration-120 [&_a]:hover:bg-cool-silver [&_a]:focus-visible:outline-2 [&_a]:focus-visible:outline-offset-2 [&_a]:focus-visible:outline-ring motion-reduce:[&_a]:transition-none [&_li]:pl-1 [&_p]:text-justify [&_strong]:font-bold [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
              {content}
            </div>
          </section>
        ))}
      </div>
    </LegalContents>
  )
}
