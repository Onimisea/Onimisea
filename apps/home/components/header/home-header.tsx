import { AskSeraLink } from "@/components/hero-actions"
import Image from "next/image"
import Link from "next/link"

import { HeaderNavigation } from "./header-navigation"
import { MobileHeaderMenu } from "./mobile-header-menu"

const logoSizes =
  "(min-width: 80rem) 11rem, (min-width: 48rem) 9.75rem, (min-width: 20rem) 9rem, 6.75rem"

export function HomeHeader() {
  return (
    <header className="[--background:var(--color-deep-navy-black)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-background focus:px-4 focus:py-3 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <div className="bg-background">
        <div className="site-content flex min-h-18 items-center justify-between gap-3 md:min-h-20 xl:min-h-24 xl:gap-6">
          <Link
            href="/"
            aria-label="Onimisea home"
            className="relative h-9 w-(--site-wordmark-width) shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none mobile:h-12 md:h-14 xl:h-16"
          >
            <Image
              src="/images/header/onimisea-logo-dark.webp"
              alt=""
              fill
              sizes={logoSizes}
              className="object-contain object-left"
            />
          </Link>
          <HeaderNavigation className="hidden flex-1 justify-end [@media(width>840px)]:flex" />
          <div className="flex shrink-0 items-center gap-1.5 md:gap-2 xl:gap-3">
            <AskSeraLink className="hidden min-[568px]:inline-flex" />
            <MobileHeaderMenu />
          </div>
        </div>
      </div>
    </header>
  )
}
