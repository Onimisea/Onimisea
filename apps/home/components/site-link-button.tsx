"use client"

import { LinkButton } from "@workspace/ui/components/button"
import Link from "next/link"
import type { ComponentProps } from "react"

type SiteLinkButtonProps = Omit<
  ComponentProps<typeof LinkButton>,
  "href" | "render"
> &
  Pick<ComponentProps<typeof Link>, "onNavigate" | "prefetch"> & {
    href: string
  }

export function SiteLinkButton({
  href,
  onNavigate,
  prefetch,
  ...props
}: SiteLinkButtonProps) {
  return (
    <LinkButton
      {...props}
      href={href}
      render={(linkProps) =>
        "href" in linkProps ? (
          <Link
            {...linkProps}
            href={href}
            onNavigate={onNavigate}
            prefetch={prefetch}
          />
        ) : (
          <span {...linkProps} />
        )
      }
    />
  )
}
