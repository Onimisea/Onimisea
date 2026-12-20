import Image from "next/image"
import Link from "next/link"

const navigation = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services/managed-ai-website" },
  { label: "Products", href: "/#products" },
  { label: "Engineering Work", href: "/work" },
  { label: "Blog", href: "/blog" },
]

const legalLinks = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
]

const linkClassName =
  "inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold transition-colors duration-120 hover:text-solar-orange focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none md:text-base"

export function HomeFooter() {
  const year = new Date().getUTCFullYear()

  return (
    <footer className="shrink-0 text-white">
      <div className="bg-footer-surface">
        <div className="site-content grid justify-items-center gap-y-2 pt-6 pb-10 text-center md:pt-8 md:pb-14 lg:grid-cols-[1fr_auto] lg:items-center lg:justify-items-start lg:gap-x-8 lg:pb-20 lg:text-left">
          <Link
            href="/"
            aria-label="Onimisea home"
            className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Image
              src="/images/header/onimisea-logo-dark.webp"
              alt=""
              width={640}
              height={214}
              sizes="(min-width: 64rem) 9.421875rem, (min-width: 48rem) 7.3125rem, 6.1875rem"
              className="h-auto w-[6.1875rem] md:w-[7.3125rem] lg:w-[9.421875rem]"
            />
          </Link>

          <nav aria-label="Footer" className="max-w-full">
            <ul className="flex flex-wrap justify-center gap-x-1 gap-y-1 sm:gap-x-3 lg:-mx-2 lg:justify-start xl:gap-x-8">
              {navigation.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className={linkClassName}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Legal" className="lg:order-last lg:justify-self-end">
            <ul className="-mx-2 flex flex-wrap justify-center gap-x-4 lg:justify-start">
              {legalLinks.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} prefetch={false} className={linkClassName}>
                    {label}
                  </Link>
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
