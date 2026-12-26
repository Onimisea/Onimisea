import Image from "next/image"
import Link from "next/link"
import type { ComponentProps } from "react"

export function SiteWordmark({
  className,
  image,
}: {
  className: string
  image: Omit<ComponentProps<typeof Image>, "src" | "alt">
}) {
  return (
    <Link href="/" aria-label="Onimisea home" className={className}>
      <Image src="/images/header/onimisea-logo-dark.webp" alt="" {...image} />
    </Link>
  )
}
