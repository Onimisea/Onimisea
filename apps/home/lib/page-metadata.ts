import type { Metadata } from "next"

import { siteName } from "./site"

const shareImage = {
  url: "/images/social/onimisea-share.jpg",
  width: 1200,
  height: 630,
  alt: "Two founders discussing a plan together at a desk",
}

export function pageMetadata({
  title,
  description,
  path,
}: {
  title: string
  description: string
  path: string
}): Metadata {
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
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  }
}
