"use client"

import { ArticleContent, featuredDocument } from "@workspace/ui/components/article-content"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import Link from "next/link"
import { useState } from "react"

import { useAdmin } from "../session/context.ts"
import { LoadState, PageHeader } from "../shared/ui.tsx"
import { useData } from "../shared/use-data.ts"
import { ARTICLE_LINK } from "../articles/article-list.tsx"

/** The website's article canvas is white, so the preview is too. */
const PUBLIC_CANVAS = "bg-white text-midnight-navy [--background:#fff] [--foreground:var(--color-midnight-navy)] [--muted-foreground:#34485a] [--muted:var(--color-cool-silver)] [--border:#b8bfcc] [--ring:var(--color-midnight-navy)] [color-scheme:light]"

function ArticleView({ id }: { id: string }) {
  const { api } = useAdmin()
  const preview = useData(() => api.preview(id), [id])
  if (!preview.data) return <LoadState loading={preview.loading} error={preview.error} retry={preview.reload} />
  const { revision, media } = preview.data
  const lead = featuredDocument(media, {
    mediaId: revision.featured_media_id,
    alt: revision.featured_alt,
    posterId: revision.featured_poster_id,
    captionsId: revision.featured_captions_id,
    transcript: revision.featured_transcript,
  })
  return (
    <article className="mx-auto grid w-full max-w-3xl content-start gap-6 px-[5%] py-10">
      <header className="grid gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight break-words md:text-5xl">{revision.title}</h1>
        {(revision.subtitle || revision.excerpt) && <p className="text-lg text-muted-foreground">{revision.subtitle || revision.excerpt}</p>}
      </header>
      {lead && <ArticleContent document={lead} media={media} />}
      <ArticleContent document={revision.body} media={media} />
    </article>
  )
}

const WIDTHS = { Desktop: "w-full", Phone: "w-[390px] max-w-full" }

/** `framed` is the page inside the preview's frame, so phone layout is real. */
export function PreviewScreen({ id, framed }: { id: string; framed?: boolean }) {
  const [width, setWidth] = useState<keyof typeof WIDTHS>("Desktop")
  if (framed) {
    return <main className={cn("min-h-svh", PUBLIC_CANVAS)}><ArticleView id={id} /></main>
  }
  return (
    <>
      <PageHeader title="Preview">
        <div role="group" aria-label="Preview width" className="flex gap-2">
          {(Object.keys(WIDTHS) as (keyof typeof WIDTHS)[]).map((name) => (
            <Button key={name} variant={width === name ? "default" : "outline"} aria-pressed={width === name} onPress={() => setWidth(name)}>{name}</Button>
          ))}
        </div>
        <Link href={`/articles/${id}`} className={cn(ARTICLE_LINK, "px-2 text-sm")}>Back to editing</Link>
      </PageHeader>
      <iframe title="Article preview" src={`/preview-frame/${id}`} className={cn("mx-auto h-[75svh] rounded-2xl border bg-white", WIDTHS[width])} />
    </>
  )
}
