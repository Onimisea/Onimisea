"use client"

import { useAskSera } from "@/components/sera-voice"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { Sparkle } from "lucide-react"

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
  const open = useAskSera()
  return (
    <Button
      variant={variant}
      size="lg"
      aria-haspopup="dialog"
      onPress={() => {
        onNavigate?.()
        open()
      }}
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
  )
}
