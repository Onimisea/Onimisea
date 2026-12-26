import { siteUrl } from "@/lib/site"
import { NextResponse, type NextRequest } from "next/server"

const preferred = new URL(siteUrl)

// Send every other address to the preferred one in a single hop.
export function proxy(request: NextRequest) {
  const host = request.headers.get("host")
  const isAlternateHost = host === `www.${preferred.host}`
  const isInsecure =
    host === preferred.host &&
    request.headers.get("x-forwarded-proto") === "http"

  if (!isAlternateHost && !isInsecure) return NextResponse.next()

  const { pathname, search } = request.nextUrl
  return NextResponse.redirect(new URL(`${pathname}${search}`, preferred), 308)
}

export const config = {
  matcher: "/((?!_next/).*)",
}
