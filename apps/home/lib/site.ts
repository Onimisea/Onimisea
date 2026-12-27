// Approved public facts. Pages, metadata and structured data read from here.
// Publish a term only once it is approved.
export const siteUrl = "https://onimisea.com"
export const siteName = "Onimisea"

export const founder = {
  name: "Ahmed Tijani",
  jobTitle: "Software and AI engineer",
  image: "/images/about/ahmed-portrait-direct.webp",
  profiles: ["https://github.com/Onimisea"],
}

export const offer = {
  name: "AI-optimised Website",
  category: "Managed website for home-service businesses",
  description:
    "A managed website, new or improved, optimised for Google and AI search, that helps local homeowners find a business and book a visit through a browser-based voice assistant.",
  setupPrice: 797,
  monthlyPrice: 375,
}

export const formatUsd = (amount: number) =>
  `$${amount.toLocaleString("en-US")}`
