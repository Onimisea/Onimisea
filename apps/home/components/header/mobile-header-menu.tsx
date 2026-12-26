"use client"

import { AskSeraButton } from "@/components/hero-actions"
import { Button } from "@workspace/ui/components/button"
import {
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { MenuIcon } from "lucide-react"
import { useEffect, useState } from "react"

import { HeaderNavigation } from "./header-navigation"

export function MobileHeaderMenu() {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    if (!isOpen) return

    const desktop = window.matchMedia("(width > 840px)")
    const closeOnDesktop = () => {
      if (desktop.matches) setIsOpen(false)
    }

    desktop.addEventListener("change", closeOnDesktop)
    closeOnDesktop()
    return () => desktop.removeEventListener("change", closeOnDesktop)
  }, [isOpen])

  const closeMenu = () => setIsOpen(false)

  return (
    <SheetTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button
        aria-label="Open menu"
        variant="outline-brand"
        size="icon-lg"
        className="size-11 [@media(width>840px)]:hidden"
      >
        <MenuIcon aria-hidden="true" />
      </Button>
      <SheetContent
        closeButtonVariant="outline-brand"
        closeButtonClassName="top-3.5 right-[5vw] md:top-4.5"
        overlayClassName="bg-deep-navy-black/55 supports-backdrop-filter:backdrop-blur-[5px]"
        className="max-h-dvh overflow-hidden rounded-l-[18px] bg-background ring-1 ring-cool-silver/30 [--background:var(--color-deep-navy-black)] ring-inset data-[side=right]:w-[min(75%,300px)] data-[side=right]:border-l-0"
      >
        <SheetHeader className="mx-5 min-h-18 shrink-0 justify-center border-b border-cool-silver/30 px-1.5 py-0 md:min-h-20">
          <SheetTitle className="text-lg font-semibold">Menu</SheetTitle>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          <HeaderNavigation
            className="shrink-0 px-5 pt-[35px]"
            inMenu
            onNavigate={closeMenu}
          />
          <SheetFooter className="shrink-0 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <AskSeraButton
              onNavigate={closeMenu}
              className="min-h-11 w-full gap-2.5 text-base font-semibold"
              inMenu
            />
          </SheetFooter>
        </div>
      </SheetContent>
    </SheetTrigger>
  )
}
