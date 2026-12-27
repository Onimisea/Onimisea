"use client"

import { SiteLinkButton } from "@/components/site-link-button"
import { Button } from "@workspace/ui/components/button"
import {
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { Sparkle } from "lucide-react"
import { useState } from "react"

export function AskSeraButton({
  className,
  inMenu = false,
  variant = "brand",
  onNavigate,
}: {
  className?: string
  inMenu?: boolean
  variant?: "brand" | "outline-brand"
  onNavigate?: () => void
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <SheetTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button
        variant={variant}
        size="lg"
        className={cn(
          !inMenu && "min-h-11",
          !inMenu &&
            variant === "brand" &&
            "hover:border-solar-orange hover:text-solar-orange focus:border-solar-orange focus:text-solar-orange",
          className
        )}
      >
        {inMenu && (
          <Sparkle aria-hidden="true" className="size-5" strokeWidth={1.7} />
        )}
        Ask Sera
      </Button>
      <SheetContent
        side="bottom"
        className="mx-auto max-w-lg rounded-t-2xl bg-midnight-navy pb-[env(safe-area-inset-bottom)] [--foreground:white] [--muted-foreground:var(--color-cool-silver)]"
        closeButtonVariant="outline-brand"
      >
        <SheetHeader className="pr-16">
          <SheetTitle>Sera is coming soon</SheetTitle>
          <SheetDescription>
            When Sera is ready, you can speak with the browser-based voice
            assistant from any page on Onimisea.
          </SheetDescription>
          <SiteLinkButton
            href="/services/managed-ai-website#ask-sera"
            variant="outline-brand"
            size="lg"
            onNavigate={() => {
              setIsOpen(false)
              onNavigate?.()
            }}
            className="mt-3 min-h-11 self-start"
          >
            What you can ask Sera
          </SiteLinkButton>
        </SheetHeader>
      </SheetContent>
    </SheetTrigger>
  )
}
