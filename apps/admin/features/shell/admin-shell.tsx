"use client"

import { Button } from "@workspace/ui/components/button"
import { Sheet, SheetTitle, SheetTrigger } from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { Menu } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, type ReactNode } from "react"

import { useAdmin } from "../session/context.ts"

const SECTIONS = [
  { label: "Dashboard", href: "/" },
  { label: "Articles", href: "/articles" },
  { label: "Media", href: "/media" },
  { label: "Topics", href: "/topics" },
  { label: "Settings", href: "/settings" },
]

function Navigation({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const path = usePathname()
  return (
    <nav aria-label="Admin" className={className}>
      {SECTIONS.map(({ label, href }) => {
        const current = href === "/" ? path === "/" : path.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            prefetch={false}
            onNavigate={onNavigate}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold outline-none transition-colors duration-120 hover:text-solar-orange focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              current && "bg-muted font-bold text-solar-orange",
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { signOut, email } = useAdmin()
  const [open, setOpen] = useState(false)
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <header className="border-b bg-deep-navy-black">
        <div className="site-content flex min-h-18 items-center justify-between gap-3 md:min-h-20">
          <Link href="/" className="flex items-center gap-2 rounded-lg font-heading font-extrabold outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Image src="/icons/android-chrome-192x192.png" alt="" width={36} height={36} unoptimized />
            <span>Onimisea Admin</span>
          </Link>
          <Navigation className="hidden items-center gap-1 lg:flex" />
          <div className="flex items-center gap-2">
            <Button variant="outline" onPress={() => void signOut()} aria-description={email}>Sign out</Button>
            <SheetTrigger isOpen={open} onOpenChange={setOpen}>
              <Button variant="outline-brand" size="icon-lg" aria-label="Open menu" className="size-11 lg:hidden">
                <Menu aria-hidden="true" />
              </Button>
              <Sheet side="right" closeButtonVariant="outline-brand" className="bg-deep-navy-black p-6 data-[side=right]:w-[min(75%,300px)]">
                <SheetTitle>Menu</SheetTitle>
                <Navigation className="mt-8 grid gap-1" onNavigate={() => setOpen(false)} />
              </Sheet>
            </SheetTrigger>
          </div>
        </div>
      </header>
      <main id="content" className="site-content grid flex-1 content-start gap-6 py-6 md:py-10">
        {children}
      </main>
    </>
  )
}
