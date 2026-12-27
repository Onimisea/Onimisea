import type { Metadata } from "next"

import { siteName } from "./site"

const siteImage = {
  url: "/images/social/onimisea-share.jpg",
  width: 1200,
  height: 630,
  alt: "Two founders discussing a plan together at a desk",
}

export function pageMetadata({
  title,
  description,
  path,
  image,
}: {
  title: string
  description: string
  path: string
  image?: { url: string; width?: number; height?: number; alt: string }
}): Metadata {
  const images = [image ?? siteImage]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName,
      locale: "en_US",
      type: "website",
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  }
}
