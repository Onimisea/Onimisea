"use client"

import { LinkButton } from "@workspace/ui/components/button"
import type { IconType } from "react-icons"
import { FaFacebookF, FaLinkedinIn, FaWhatsapp, FaXTwitter } from "react-icons/fa6"

const NETWORKS: [name: string, Icon: IconType, address: string, query: (url: string, title: string) => Record<string, string>][] = [
  ["LinkedIn", FaLinkedinIn, "https://www.linkedin.com/sharing/share-offsite/", (url) => ({ url })],
  ["Facebook", FaFacebookF, "https://www.facebook.com/sharer/sharer.php", (u) => ({ u })],
  ["WhatsApp", FaWhatsapp, "https://wa.me/", (url, title) => ({ text: `${title} ${url}` })],
  ["X", FaXTwitter, "https://x.com/intent/post", (url, text) => ({ url, text })],
]

/** Plain links, so no network's script runs or tracks readers of the page. */
function ShareLinks({ url, title }: { url: string; title: string }) {
  return (
    <div
      role="group"
      aria-label="Share this article"
      className="fixed top-1/2 left-1 z-20 flex -translate-y-1/2 flex-col gap-2 md:left-4"
    >
      {NETWORKS.map(([name, Icon, address, query]) => (
        <LinkButton
          key={name}
          href={`${address}?${new URLSearchParams(query(url, title))}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${name} (opens in a new tab)`}
          variant="outline-brand"
          size="icon-lg"
          // Solid, so the icons stay readable over pictures.
          className="bg-white"
        >
          <Icon aria-hidden="true" />
        </LinkButton>
      ))}
    </div>
  )
}

export { ShareLinks }
