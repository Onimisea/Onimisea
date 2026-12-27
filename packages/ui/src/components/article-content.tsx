// Draws an article's stored content. The admin preview and the public website
// use this one component, so they cannot differ.

import {
  headings,
  isSafeUrl,
  type ContentDocument,
  type ContentNode,
  type Mark,
} from "@workspace/blog/content"
import type { MediaKind } from "@workspace/blog/media"
import { cn } from "@workspace/ui/lib/utils"
import { Table, TableBody, TableCell, TableHead, TableRow } from "@workspace/ui/components/table"
import { Fragment, type ReactNode } from "react"

export type ArticleMedia = Record<
  string,
  { url: string; kind: MediaKind; width?: number | null; height?: number | null }
>

const LINK = "font-semibold transition-colors duration-120 hover:text-solar-orange motion-reduce:transition-none"
const TONES: Record<string, string> = { note: "Note", tip: "Tip", info: "Information", warning: "Warning" }

const string = (value: unknown) => (typeof value === "string" ? value : undefined)
const external = (href: string) => /^https?:/i.test(href)

function Anchor({ href, className, children }: { href: unknown; className?: string; children: ReactNode }) {
  if (!isSafeUrl(href)) return <>{children}</>
  const to = href as string
  return (
    <a href={to} className={cn(LINK, className)} rel={external(to) ? "noopener noreferrer" : undefined}>
      {children}
    </a>
  )
}

function marked(text: string, marks: Mark[] = []): ReactNode {
  return marks.reduce<ReactNode>((inner, mark) => {
    if (mark.type === "bold") return <strong>{inner}</strong>
    if (mark.type === "italic") return <em>{inner}</em>
    if (mark.type === "strike") return <s>{inner}</s>
    if (mark.type === "code") return <code className="rounded-md bg-muted px-1.5 py-0.5 text-[0.9em]">{inner}</code>
    return <Anchor href={mark.attrs?.href}>{inner}</Anchor>
  }, text)
}

function Unavailable() {
  return <p className="rounded-2xl border border-dashed p-6 text-center text-sm">Media unavailable</p>
}

function Figure({ caption, className, children }: { caption?: string; className?: string; children: ReactNode }) {
  return (
    <figure className={cn("grid gap-2", className)}>
      {children}
      {caption && <figcaption className="text-center text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  )
}

const ALIGN: Record<string, string> = {
  left: "mr-auto max-w-md",
  center: "mx-auto max-w-lg",
  right: "ml-auto max-w-md",
  wide: "w-full",
}

function Block({ node, media, anchors }: { node: ContentNode; media: ArticleMedia; anchors: Map<ContentNode, string> }) {
  const attrs = node.attrs ?? {}
  const children = node.content?.map((child, index) => (
    <Block key={index} node={child} media={media} anchors={anchors} />
  ))
  const file = (id: unknown, kind: MediaKind) => {
    const found = typeof id === "string" ? media[id] : undefined
    return found?.kind === kind ? found : undefined
  }

  switch (node.type) {
    case "text":
      return <>{marked(node.text ?? "", node.marks)}</>
    case "hardBreak":
      return <br />
    case "paragraph":
      return <p className="min-h-[1lh]">{children}</p>
    case "heading": {
      const level = Math.min(Math.max(Number(attrs.level), 2), 6)
      const Heading = `h${level}` as "h2"
      return (
        <Heading
          id={anchors.get(node)}
          className={cn("scroll-mt-24 font-bold tracking-tight", level === 2 ? "text-2xl md:text-3xl" : level === 3 ? "text-xl md:text-2xl" : "text-lg")}
        >
          {children}
        </Heading>
      )
    }
    case "bulletList":
      return <ul className="grid list-disc gap-2 pl-6">{children}</ul>
    case "orderedList":
      return (
        <ol className="grid list-decimal gap-2 pl-6" start={Number(attrs.start ?? 1)}>
          {children}
        </ol>
      )
    case "listItem":
      return <li className="space-y-2">{children}</li>
    case "taskList":
      return <ul className="grid gap-2">{children}</ul>
    case "taskItem":
      return (
        <li className="flex gap-3">
          <span role="img" aria-label={attrs.checked ? "Done" : "Not done"} className="mt-1 grid size-4 shrink-0 place-content-center rounded border text-xs font-bold">
            {attrs.checked ? "✓" : ""}
          </span>
          <div className="space-y-2">{children}</div>
        </li>
      )
    case "blockquote":
      return (
        <figure className="border-l-4 border-solar-orange pl-5">
          <blockquote className="space-y-3 text-lg italic">{children}</blockquote>
          {string(attrs.attribution) && <figcaption className="mt-2 text-sm text-muted-foreground">{string(attrs.attribution)}</figcaption>}
        </figure>
      )
    case "callout":
      return (
        <aside role="note" className="space-y-2 rounded-2xl border border-solar-orange p-4 md:p-5">
          <p className="font-heading font-bold">{TONES[String(attrs.tone)] ?? "Note"}</p>
          {children}
        </aside>
      )
    case "codeBlock":
      return (
        <pre tabIndex={0} aria-label={string(attrs.language) ? `${string(attrs.language)} code` : "Code"} className="overflow-x-auto rounded-2xl border bg-muted p-4 text-sm/6">
          <code>{node.content?.map((child) => child.text).join("")}</code>
        </pre>
      )
    case "horizontalRule":
      return <hr />
    case "image": {
      const image = file(attrs.mediaId, "image")
      if (!image) return <Unavailable />
      const picture = (
        // eslint-disable-next-line @next/next/no-img-element -- used outside Next, with signed addresses
        <img src={image.url} alt={string(attrs.alt) ?? ""} width={image.width ?? undefined} height={image.height ?? undefined} loading="lazy" decoding="async" className="h-auto w-full rounded-2xl" />
      )
      return (
        <Figure caption={string(attrs.caption)} className={ALIGN[String(attrs.align ?? "wide")]}>
          {attrs.href ? <Anchor href={attrs.href}>{picture}</Anchor> : picture}
        </Figure>
      )
    }
    case "video": {
      const video = file(attrs.mediaId, "video")
      if (!video) return <Unavailable />
      const captions = file(attrs.captionsId, "captions")
      return (
        <Figure caption={string(attrs.caption)}>
          {/* Captions are optional; a transcript can stand in for them. */}
          <video src={video.url} poster={file(attrs.posterId, "image")?.url} controls preload="metadata" playsInline crossOrigin={captions ? "anonymous" : undefined} className="w-full rounded-2xl bg-black">
            {captions && <track kind="captions" src={captions.url} label="Captions" default />}
          </video>
          {string(attrs.transcript) && (
            <details className="rounded-2xl border p-4 text-sm">
              <summary className="cursor-pointer font-semibold">Transcript</summary>
              <p className="mt-2 whitespace-pre-line">{string(attrs.transcript)}</p>
            </details>
          )}
        </Figure>
      )
    }
    case "gallery":
      return <div className="grid items-start gap-3 sm:grid-cols-2">{children}</div>
    case "table":
      return (
        <Table className="border-collapse text-left text-sm" containerClassName="rounded-2xl border">
          <TableBody>{children}</TableBody>
        </Table>
      )
    case "tableRow":
      return <TableRow className="border-b last:border-0">{children}</TableRow>
    case "tableHeader":
    case "tableCell": {
      const Cell = node.type === "tableHeader" ? TableHead : TableCell
      return (
        <Cell
          className={cn("min-w-32 space-y-2 border-r p-3 align-top last:border-r-0", node.type === "tableHeader" && "bg-muted font-bold")}
          colSpan={Number(attrs.colspan ?? 1)}
          rowSpan={Number(attrs.rowspan ?? 1)}
        >
          {children}
        </Cell>
      )
    }
    case "linkCard":
      if (!isSafeUrl(attrs.href)) return null
      return (
        <Anchor href={attrs.href} className="grid gap-1 rounded-2xl border p-4 hover:border-solar-orange">
          <span className="font-heading text-lg">{string(attrs.title)}</span>
          {string(attrs.description) && <span className="text-sm font-normal text-muted-foreground">{string(attrs.description)}</span>}
        </Anchor>
      )
    default:
      return null
  }
}

export function ArticleContent({ document, media, className }: { document: ContentDocument; media: ArticleMedia; className?: string }) {
  const found = headings(document)
  const anchors = new Map(document.content.filter((node) => node.type === "heading").map((node, index) => [node, found[index]!.anchor]))
  return (
    <div className={cn("grid min-w-0 gap-6 text-base/7 break-words md:text-lg/8", className)}>
      {document.content.map((node, index) => (
        <Fragment key={String(node.attrs?.id ?? index)}>
          <Block node={node} media={media} anchors={anchors} />
        </Fragment>
      ))}
    </div>
  )
}

/** The featured image or video as a document, so it is drawn like any other. */
export function featuredDocument(
  media: ArticleMedia,
  featured: { mediaId: string | null; alt?: string | null; posterId?: string | null; captionsId?: string | null; transcript?: string | null },
): ContentDocument | null {
  const found = featured.mediaId ? media[featured.mediaId] : undefined
  if (!found) return null
  const { mediaId, alt, posterId, captionsId, transcript } = featured
  const attrs = found.kind === "image"
    ? { id: "featured", mediaId, alt: alt ?? "" }
    : { id: "featured", mediaId, posterId, captionsId, transcript }
  return { type: "doc", content: [{ type: found.kind, attrs }] }
}
