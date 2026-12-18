import "@workspace/ui/globals.css"
import { HomeFooter } from "@/components/footer/home-footer"
import { HomeHeader } from "@/components/header/home-header"
import { ThemeProvider } from "@/components/theme-provider"
import { siteIconMetadata } from "@workspace/ui/lib/site-icons"
import type { Metadata } from "next"

export const metadata: Metadata = siteIconMetadata

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-svh flex-col">
        <ThemeProvider>
          <HomeHeader />
          <main
            id="main-content"
            tabIndex={-1}
            className="site-content flex flex-1 flex-col"
          >
            {children}
          </main>
          <HomeFooter />
        </ThemeProvider>
      </body>
    </html>
  )
}
