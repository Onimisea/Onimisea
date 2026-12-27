import "@workspace/ui/globals.css"
import "./admin.css"
import bodyFont from "@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2?url"
import headingFont from "@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url"
import { siteIconMetadata } from "@workspace/ui/lib/site-icons"
import type { Metadata } from "next"
import { connection } from "next/server"
import { preload } from "react-dom"

import { ClientProvider } from "../features/session/client-provider.tsx"

export const metadata: Metadata = {
  ...siteIconMetadata,
  title: "Onimisea Admin",
  robots: { index: false, follow: false },
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Read the settings when the page is requested, not when it is built.
  await connection()
  const url = process.env.SUPABASE_URL
  const anonKey = process.env.SUPABASE_ANON_KEY
  if (!url || !anonKey) throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY must be set")

  for (const font of [bodyFont, headingFont])
    preload(font, { as: "font", type: "font/woff2", crossOrigin: "anonymous" })

  // The admin is dark throughout: the shared palette, with no white canvas.
  return (
    <html lang="en" className="dark">
      <body className="@container flex min-h-svh flex-col bg-background text-foreground">
        <ClientProvider url={url} anonKey={anonKey}>
          {children}
        </ClientProvider>
      </body>
    </html>
  )
}
