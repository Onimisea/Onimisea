"use client"

import { cn } from "@workspace/ui/lib/utils"
import { Sparkle } from "lucide-react"
import { usePathname } from "next/navigation"

import { SiteLinkButton } from "./site-link-button"

export function AskSeraLink({
  className,
  inMenu = false,
  onNavigate,
}: {
  className?: string
  inMenu?: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const href = pathname === "/" ? "/#ask-onimisea" : "/contact"

  return (
    <SiteLinkButton
      href={href}
      variant="brand"
      size="lg"
      className={cn(
        !inMenu &&
          "min-h-11 hover:border-solar-orange hover:text-solar-orange focus:border-solar-orange focus:text-solar-orange",
        className
      )}
      onNavigate={onNavigate}
      prefetch={false}
    >
      {inMenu && (
        <Sparkle aria-hidden="true" className="size-5" strokeWidth={1.7} />
      )}
      Ask Sera
    </SiteLinkButton>
  )
}
