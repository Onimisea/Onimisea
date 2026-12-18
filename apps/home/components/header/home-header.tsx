import Image from "next/image"
import Link from "next/link"

import { HeaderAskLink, HeaderNavigation } from "./header-navigation"
import { HeaderThemeToggle } from "./header-theme-toggle"
import { MobileHeaderMenu } from "./mobile-header-menu"

const logoSizes =
  "(min-width: 80rem) 11rem, (min-width: 48rem) 9.75rem, (min-width: 20rem) 9rem, 6.75rem"

export function HomeHeader() {
  return (
    <header className="dark:[--background:var(--color-deep-navy-black)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-card focus:px-4 focus:py-3 focus:ring-2 focus:ring-ring dark:focus:bg-background"
      >
        Skip to content
      </a>
      <div className="bg-card dark:bg-background">
        <div className="site-content flex min-h-18 items-center justify-between gap-3 md:min-h-20 xl:min-h-24 xl:gap-6">
          <Link
            href="/"
            aria-label="Onimisea home"
            className="relative h-9 w-(--site-wordmark-width) shrink-0 rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none mobile:h-12 md:h-14 xl:h-16"
          >
            <Image
              src="/images/header/onimisea-logo-light.webp"
              alt=""
              fill
              sizes={logoSizes}
              className="object-contain object-left dark:hidden"
            />
            <Image
              src="/images/header/onimisea-logo-dark.webp"
              alt=""
              fill
              sizes={logoSizes}
              className="hidden object-contain object-left dark:block"
            />
          </Link>
          <HeaderNavigation className="hidden flex-1 justify-center [@media(width>840px)]:flex" />
          <div className="flex shrink-0 items-center gap-1.5 md:gap-2 xl:gap-3">
            <HeaderThemeToggle />
            <HeaderAskLink className="hidden min-h-11 min-[568px]:inline-flex" />
            <MobileHeaderMenu />
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-[clamp(0.5rem,1.75vw,1.5625rem)]"
      >
        <div className="absolute inset-x-0 top-0 h-[16%] bg-linear-to-b from-card to-transparent dark:from-background" />
        <div className="absolute inset-0 bg-[url('/images/header/wave-light.webp')] [mask-image:linear-gradient(to_bottom,transparent,black_14%)] bg-size-[100%_100%] bg-no-repeat dark:bg-[url('/images/header/wave-dark.webp')]" />
      </div>
    </header>
  )
}
