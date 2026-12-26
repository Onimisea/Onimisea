import { founder, offer, siteName, siteUrl } from "./site"

const ids = {
  website: `${siteUrl}/#website`,
  organization: `${siteUrl}/#organization`,
  founder: `${siteUrl}/#founder`,
  service: `${siteUrl}/services/managed-ai-website#service`,
}

export const siteStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": ids.website,
      url: siteUrl,
      name: siteName,
      publisher: { "@id": ids.organization },
    },
    {
      "@type": "Organization",
      "@id": ids.organization,
      name: siteName,
      url: siteUrl,
      logo: `${siteUrl}/icons/android-chrome-512x512.png`,
      founder: { "@id": ids.founder },
    },
    {
      "@type": "Person",
      "@id": ids.founder,
      name: founder.name,
      jobTitle: founder.jobTitle,
      url: `${siteUrl}/#about`,
      image: `${siteUrl}${founder.image}`,
      sameAs: founder.profiles,
    },
  ],
}

const price = (name: string, amount: number, unitText?: string) => ({
  "@type": "Offer",
  name,
  price: amount,
  priceCurrency: "USD",
  ...(unitText && {
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: amount,
      priceCurrency: "USD",
      unitText,
    },
  }),
})

export const serviceStructuredData = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": ids.service,
  name: offer.name,
  serviceType: offer.category,
  description: offer.description,
  url: `${siteUrl}/services/managed-ai-website`,
  provider: { "@id": ids.organization },
  offers: [
    price("One-time setup", offer.setupPrice),
    price("Ongoing management", offer.monthlyPrice, "per month"),
  ],
}

export const workStructuredData = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: `${siteUrl}/work`,
  isPartOf: { "@id": ids.website },
  mainEntity: { "@id": ids.founder },
}

export const serviceBreadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { name: "Home", item: `${siteUrl}/` },
    { name: offer.name, item: `${siteUrl}/services/managed-ai-website` },
  ].map((crumb, index) => ({
    "@type": "ListItem",
    position: index + 1,
    ...crumb,
  })),
}
