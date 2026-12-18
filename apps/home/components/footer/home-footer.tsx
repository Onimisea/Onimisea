import Image from "next/image"
import Link from "next/link"

const links = [
  { label: "Blog", href: "/blog" },
  { label: "Ask Sera", href: "/contact" },
  { label: "Privacy", href: "/privacy" },
]

export function HomeFooter() {
  const year = new Date().getUTCFullYear()

  return (
    <footer className="shrink-0 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-[clamp(2.75rem,9.7vw,8.75rem)]"
      >
        <div className="absolute inset-0 bg-[url('/images/footer/wave.webp')] bg-size-[100%_100%] bg-no-repeat" />
        <div className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-b from-transparent to-deep-navy-black" />
      </div>
      <div className="bg-deep-navy-black">
        <div className="site-content pt-2 pb-8 md:pb-10">
          <div className="flex flex-col items-center gap-3 min-[480px]:flex-row min-[480px]:justify-between min-[480px]:gap-6">
            <Link
              href="/"
              aria-label="Onimisea home"
              className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solar-gold"
            >
              <Image
                src="/images/header/onimisea-logo-dark.webp"
                alt=""
                width={640}
                height={214}
                sizes="(min-width: 80rem) 8.25rem, (min-width: 48rem) 7.3125rem, (min-width: 20rem) 6.75rem, 5.0625rem"
                className="h-auto w-[calc(var(--site-wordmark-width)*0.75)]"
              />
            </Link>
            <nav aria-label="Footer">
              <ul className="flex flex-wrap items-center justify-center gap-x-3 min-[480px]:justify-end min-[480px]:gap-x-5 xl:gap-x-8">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      prefetch={false}
                      className="inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold transition-colors duration-120 hover:text-solar-gold focus:text-solar-gold focus-visible:outline-2 focus-visible:outline-solar-gold motion-reduce:transition-none md:text-base"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <p className="mt-5 text-center text-sm text-cool-silver md:mt-7">
            © {year} Onimisea. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
