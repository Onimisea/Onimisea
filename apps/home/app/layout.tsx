import "@workspace/ui/globals.css"
import bodyFont from "@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2?url"
import headingFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url"
import { HomeFooter } from "@/components/footer/home-footer"
import { SeraVoiceProvider } from "@/components/sera-voice"
import { HomeHeader } from "@/components/header/home-header"
import { JsonLd } from "@/components/json-ld"
import { PageScrollTrail } from "@/components/page-scroll-trail"
import { siteUrl } from "@/lib/site"
import { siteStructuredData } from "@/lib/structured-data"
import { siteIconMetadata } from "@workspace/ui/lib/site-icons"
import type { Metadata } from "next"
import { preload } from "react-dom"

export const metadata: Metadata = {
  ...siteIconMetadata,
  metadataBase: new URL(siteUrl),
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  // Fetch the text fonts early so headings do not move when they arrive.
  for (const font of [bodyFont, headingFont])
    preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" })

  return (
    <html
      lang="en"
      className="motion-safe:scroll-smooth"
      data-scroll-behavior="smooth"
    >
      <body className="@container flex min-h-svh flex-col bg-white">
        <JsonLd data={siteStructuredData} />
        <SeraVoiceProvider>
          <HomeHeader />
          <PageScrollTrail>{children}</PageScrollTrail>
          <HomeFooter />
        </SeraVoiceProvider>
      </body>
    </html>
  )
}
