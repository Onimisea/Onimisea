import { cn } from "@workspace/ui/lib/utils"
import { Box, CodeXml, Layers, SquareMenu, type LucideIcon } from "lucide-react"
import Link from "next/link"
import type { ComponentProps } from "react"

type NavigationDestination = {
  label: string
  href: string
  icon: LucideIcon
  footerLabel?: string
}

export const siteNavigation: readonly NavigationDestination[] = [
  {
    label: "Managed Services",
    href: "/services/managed-ai-website",
    icon: Layers,
    footerLabel: "Services",
  },
  { label: "Products", href: "/#products", icon: Box },
  { label: "Engineering Work", href: "/work", icon: CodeXml },
  { label: "Blog", href: "/blog", icon: SquareMenu },
]

export function SiteNavLink({
  className,
  ...props
}: ComponentProps<typeof Link>) {
  return (
    <Link
      prefetch={false}
      className={cn(
        "min-h-11 items-center rounded-lg text-sm font-semibold transition-colors duration-120 hover:text-solar-orange motion-reduce:transition-none",
        className
      )}
      {...props}
    />
  )
}
