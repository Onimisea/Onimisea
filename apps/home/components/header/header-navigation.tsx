"use client"

import { SiteNavLink, siteNavigation } from "@/components/site-navigation"
import { cn } from "@workspace/ui/lib/utils"
import { usePathname } from "next/navigation"

type HeaderLinkProps = {
  className?: string
  inMenu?: boolean
  onNavigate?: () => void
}

export function HeaderNavigation({
  className,
  onNavigate,
  inMenu = false,
}: HeaderLinkProps) {
  const pathname = usePathname()

  return (
    <nav aria-label="Primary" className={className}>
      <ul
        className={cn(
          "flex",
          inMenu ? "flex-col" : "items-center gap-1 xl:gap-3"
        )}
      >
        {siteNavigation.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <SiteNavLink
              href={href}
              onNavigate={onNavigate}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "flex text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=page]:font-bold",
                inMenu
                  ? "min-h-12 gap-4 px-2 py-2 text-base"
                  : "px-2 whitespace-nowrap xl:px-3 xl:text-base"
              )}
            >
              {inMenu && (
                <Icon
                  aria-hidden="true"
                  className="size-6 shrink-0"
                  strokeWidth={1.6}
                />
              )}
              <span>{label}</span>
            </SiteNavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
