"use client"

// Browse and upload files. Used by the media screen and by the picker.

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Progress } from "@workspace/ui/components/progress"
import type { MediaKind } from "@workspace/blog/media"
import { useState, type ReactNode } from "react"

import { useAdmin } from "../session/context.ts"
import { Pager } from "../shared/pager.tsx"
import { Empty, Field, LoadState } from "../shared/ui.tsx"
import { useData } from "../shared/use-data.ts"
import { listMedia, MEDIA_PAGE_SIZE, type MediaAsset } from "./data.ts"
import { Thumbnail } from "./thumbnail.tsx"
import { useUploads } from "./use-uploads.ts"

const ACCEPT: Record<MediaKind, string> = { image: "image/jpeg,image/png,image/webp", video: "video/mp4", captions: "text/vtt,.vtt" }
const NAMES: Record<MediaKind, string> = { image: "Images", video: "Videos", captions: "Captions" }

export function MediaLibrary({ kinds = ["image", "video", "captions"], actions, reloadKey = 0, onUploaded }: {
  kinds?: MediaKind[]
  actions: (asset: MediaAsset) => ReactNode
  reloadKey?: number
  onUploaded?: (id: string) => void
}) {
  const { db } = useAdmin()
  const [kind, setKind] = useState<MediaKind | "">(kinds.length === 1 ? kinds[0]! : "")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const list = useData(
    () => listMedia(db, { kind: kind || undefined, search, page }),
    [db, kind, search, page, reloadKey],
  )
  const uploads = useUploads((id) => {
    list.reload()
    onUploaded?.(id)
  })
  const rows = list.data?.rows.filter((row) => kinds.includes(row.kind as MediaKind)) ?? []

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Upload files" hint="JPEG, PNG or WebP up to 10 MB, MP4 up to 200 MB, VTT captions">
          {(id) => (
            <Input
              id={id}
              type="file"
              multiple
              accept={kinds.map((item) => ACCEPT[item]).join(",")}
              onChange={(event) => {
                uploads.add(event.target.files ?? [])
                event.target.value = ""
              }}
            />
          )}
        </Field>
        <Field label="Search file names">
          {(id) => <Input id={id} type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} />}
        </Field>
        {kinds.length > 1 && (
          <Field label="Type">
            {(id) => (
              <NativeSelect id={id} className="w-full" value={kind} onChange={(event) => { setKind(event.target.value as MediaKind | ""); setPage(1) }}>
                <NativeSelectOption value="">All</NativeSelectOption>
                {kinds.map((item) => <NativeSelectOption key={item} value={item}>{NAMES[item]}</NativeSelectOption>)}
              </NativeSelect>
            )}
          </Field>
        )}
      </div>

      {uploads.items.length > 0 && (
        <ul className="grid gap-2" aria-live="polite">
          {uploads.items.map((item) => (
            <li key={item.key} className="grid gap-2 rounded-2xl border p-3 text-sm sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid min-w-0 gap-1">
                <span className="truncate font-semibold">{item.file.name}</span>
                {item.error ? <span className="text-destructive">{item.error}</span> : <Progress value={item.percent} aria-label={`Uploading ${item.file.name}`} />}
              </div>
              <div className="flex gap-2">
                {item.error && <Button size="sm" onPress={() => uploads.retry(item)}>Retry</Button>}
                <Button size="sm" variant="outline" onPress={() => uploads.cancel(item)}>{item.error ? "Dismiss" : "Cancel upload"}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <LoadState loading={list.loading && !list.data} error={list.error} retry={list.reload} />
      {list.data && rows.length === 0 && <Empty>No files yet</Empty>}
      <ul className="grid gap-3 mobile-xl:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {rows.map((row) => (
          <Card as="li" key={row.id} className="grid min-w-0 content-start gap-2 p-3">
            <Thumbnail id={row.id} kind={row.kind} name={row.original_name ?? "Untitled file"} controls />
            <p className="truncate text-sm font-semibold" title={row.original_name ?? undefined}>{row.original_name ?? "Untitled file"}</p>
            <p className="text-xs text-muted-foreground">
              {(row.byte_size / 1024 / 1024).toFixed(row.byte_size < 104858 ? 2 : 1)} MB
              {row.width ? ` · ${row.width} × ${row.height}` : ""}
              {row.public_at ? " · Public" : " · Private"}
            </p>
            <div className="flex flex-wrap gap-2">{actions(row)}</div>
          </Card>
        ))}
      </ul>
      <Pager page={page} size={MEDIA_PAGE_SIZE} total={list.data?.total ?? 0} onPage={setPage} />
    </div>
  )
}
