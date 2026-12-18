"use client"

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

import { HeaderAskLink, HeaderNavigation } from "./header-navigation"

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
        className="size-11 max-mobile:size-[2.0625rem] max-mobile:[&_svg:not([class*='size-'])]:size-3 [@media(width>840px)]:hidden"
      >
        <MenuIcon aria-hidden="true" />
      </Button>
      <SheetContent
        closeButtonVariant="outline-brand"
        closeButtonClassName="top-3.5 right-[5vw] md:top-4.5"
        overlayClassName="bg-midnight-navy/50 supports-backdrop-filter:backdrop-blur-[5px] dark:bg-deep-navy-black/55"
        className="max-h-dvh overflow-y-auto rounded-l-2xl bg-cool-silver ring-1 ring-midnight-navy/15 ring-inset data-[side=right]:w-[min(75%,300px)] data-[side=right]:border-l-0 dark:bg-background dark:ring-deep-blue/65 dark:[--background:var(--color-deep-navy-black)]"
      >
        <SheetHeader className="mx-5 min-h-18 shrink-0 justify-center border-b border-input/50 px-1.5 py-0 md:min-h-20 dark:border-deep-blue/80">
          <SheetTitle className="text-lg font-semibold">Menu</SheetTitle>
        </SheetHeader>
        <HeaderNavigation
          className="shrink-0 px-5 pt-[35px]"
          inMenu
          onNavigate={closeMenu}
        />
        <SheetFooter className="shrink-0 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <HeaderAskLink
            className="min-h-11 w-full gap-2.5 text-base font-semibold"
            inMenu
            onNavigate={closeMenu}
          />
        </SheetFooter>
      </SheetContent>
    </SheetTrigger>
  )
}
