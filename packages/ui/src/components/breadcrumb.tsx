"use client"

import { cn } from "cn"
import type { ReactElement, ComponentProps } from "react"
import { Breadcrumb as Item, Breadcrumbs, Link, type LinkProps } from "react-aria-components"

export interface Crumb {
  label: string
  /** Left out for the current page. */
  href?: string
}

function Breadcrumb({
  items,
  renderLink,
  className,
}: {
  items: Crumb[]
  /** Lets an app draw links with its own router. */
  renderLink?: (props: ComponentProps<"a">) => ReactElement
  className?: string
}) {
  return (
    <nav aria-label="Breadcrumb" data-slot="breadcrumb" className={cn(className)}>
      <Breadcrumbs className="flex flex-wrap items-center gap-x-2 text-sm wrap-break-word text-solar-orange">
        {items.map(({ label, href }) => (
          <Item key={label} id={label} className="inline-flex min-w-0 items-center gap-2">
            {href ? (
              <>
                <Link
                  href={href}
                  render={renderLink && ((props) => renderLink(props as ComponentProps<"a">)) as LinkProps["render"]}
                  className="inline-flex min-h-8 items-center rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
                >
                  {label}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            ) : (
              <span aria-current="page" className="font-bold">
                {label}
              </span>
            )}
          </Item>
        ))}
      </Breadcrumbs>
    </nav>
  )
}

export { Breadcrumb }
