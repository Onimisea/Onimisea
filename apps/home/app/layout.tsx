import "@workspace/ui/globals.css"
import { HomeFooter } from "@/components/footer/home-footer"
import { HomeHeader } from "@/components/header/home-header"
import { siteIconMetadata } from "@workspace/ui/lib/site-icons"
import type { Metadata } from "next"

export const metadata: Metadata = siteIconMetadata

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className="@container flex min-h-svh flex-col bg-white">
        <HomeHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="site-content flex flex-1 flex-col text-foreground [--background:#fff] [--foreground:var(--color-midnight-navy)] [--muted-foreground:#34485a] [--ring:var(--color-midnight-navy)]"
        >
          {children}
        </main>
        <HomeFooter />
      </body>
    </html>
  )
}
