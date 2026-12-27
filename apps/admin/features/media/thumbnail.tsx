"use client"

import { cn } from "@workspace/ui/lib/utils"
import { Captions, Film } from "lucide-react"

import { useAdmin } from "../session/context.ts"
import { useData } from "../shared/use-data.ts"

/** A private file, shown through a short-lived address. */
export function Thumbnail({ id, kind, name, controls, round }: { id: string; kind: string; name: string; controls?: boolean; round?: boolean }) {
  const { api } = useAdmin()
  const address = useData(() => api.mediaUrl(id), [id])
  const url = address.data?.url
  // The media is positioned inside the frame, so a tall picture cannot spill past it.
  const frame = cn("relative grid place-items-center overflow-hidden bg-muted", round ? "size-32 rounded-full" : "aspect-video w-full rounded-xl")
  if (kind === "captions" || !url) {
    const Icon = kind === "video" ? Film : Captions
    return <div className={frame}>{address.error ? <span className="text-xs">Unavailable</span> : <Icon aria-hidden="true" />}</div>
  }
  return (
    <div className={frame}>
      {kind === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- a signed private address cannot be optimised
        <img src={url} alt={name} loading="lazy" className={cn("absolute inset-0 h-full w-full", round ? "object-cover object-[50%_30%]" : "object-contain")} />
      ) : (
        <video src={url} aria-label={name} controls={controls} preload="metadata" className="absolute inset-0 h-full w-full" />
      )}
    </div>
  )
}
