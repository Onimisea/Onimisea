import { SiteNavLink, siteNavigation } from "@/components/site-navigation"
import { SiteWordmark } from "@/components/site-wordmark"

const navigation = [
  { label: "Home", href: "/" },
  ...siteNavigation.map(({ href, label, footerLabel }) => ({
    href,
    label: footerLabel ?? label,
  })),
]

const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
]

const linkClassName =
  "inline-flex px-2 focus-visible:outline-2 focus-visible:outline-ring md:text-base"

export function HomeFooter() {
  const year = new Date().getUTCFullYear()

  return (
    <footer className="shrink-0 text-white">
      <div className="bg-footer-surface">
        <div className="site-content grid justify-items-center gap-y-2 pt-6 pb-10 text-center md:pt-8 md:pb-14 lg:grid-cols-[1fr_auto] lg:items-center lg:justify-items-start lg:gap-x-8 lg:pb-20 lg:text-left">
          <SiteWordmark
            className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            image={{
              width: 640,
              height: 214,
              sizes:
                "(min-width: 64rem) 9.421875rem, (min-width: 48rem) 7.3125rem, 6.1875rem",
              className:
                "h-auto w-[6.1875rem] md:w-[7.3125rem] lg:w-[9.421875rem]",
            }}
          />

          <nav aria-label="Footer" className="max-w-full">
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-1 sm:gap-x-3 lg:-mx-2 lg:justify-start xl:gap-x-8">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <SiteNavLink href={href} className={linkClassName}>
                    {label}
                  </SiteNavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal" className="lg:order-last lg:justify-self-end">
            <ul className="-mx-2 flex flex-wrap justify-center gap-x-4 lg:justify-start">
              {legalLinks.map(({ href, label }) => (
                <li key={href}>
                  <SiteNavLink href={href} className={linkClassName}>
                    {label}
                  </SiteNavLink>
                </li>
              ))}
            </ul>
          </nav>

          <p className="text-sm text-cool-silver md:text-base lg:text-lg">
            © {year} Onimisea. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
