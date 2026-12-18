"use client"

import { LinkButton } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Box, CodeXml, Info, Layers, Sparkle, SquareMenu } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

const destinations = [
  { label: "Managed Services", href: "/#managed-services", icon: Layers },
  { label: "Products", href: "/#products", icon: Box },
  { label: "Engineering Work", href: "/work", icon: CodeXml },
  { label: "Blog", href: "/blog", icon: SquareMenu },
  { label: "About", href: "/about", icon: Info },
]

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
        {destinations.map(({ label, href, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              onNavigate={onNavigate}
              aria-current={pathname === href ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center rounded-lg font-semibold text-foreground transition-colors duration-120 hover:text-solar-orange focus:text-solar-orange focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none aria-[current=page]:font-bold motion-reduce:transition-none dark:hover:text-solar-gold dark:focus:text-solar-gold",
                inMenu
                  ? "min-h-12 gap-4 px-2 py-2 text-base"
                  : "px-2 text-sm whitespace-nowrap xl:px-3 xl:text-base"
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
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function HeaderAskLink({
  className,
  inMenu,
  onNavigate,
}: HeaderLinkProps) {
  const pathname = usePathname()
  const href = pathname === "/" ? "/#ask-onimisea" : "/contact"

  return (
    <LinkButton
      href={href}
      variant="brand"
      size="lg"
      className={className}
      render={(props) =>
        "href" in props ? (
          <Link
            {...props}
            href={href}
            onNavigate={onNavigate}
            prefetch={false}
          />
        ) : (
          <span {...props} />
        )
      }
    >
      {inMenu && (
        <Sparkle aria-hidden="true" className="size-5" strokeWidth={1.7} />
      )}
      Ask Sera
    </LinkButton>
  )
}
