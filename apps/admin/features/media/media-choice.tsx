"use client"

// One optional file in a form: what is chosen, choose another, or remove it.

import { Button } from "@workspace/ui/components/button"
import type { MediaKind } from "@workspace/blog/media"
import { useState } from "react"

import { useAdmin } from "../session/context.ts"
import { useData } from "../shared/use-data.ts"
import { getMedia } from "./data.ts"
import { MediaPicker, type PickerRequest } from "./media-picker.tsx"
import { Thumbnail } from "./thumbnail.tsx"

export function MediaChoice({ label, kinds, value, onChange, round }: {
  label: string
  kinds: MediaKind[]
  value: string | null
  onChange: (id: string | null, kind?: string) => void
  round?: boolean
}) {
  const { db } = useAdmin()
  const [request, setRequest] = useState<PickerRequest | null>(null)
  const file = useData(async () => (value ? (await getMedia(db, [value])).get(value) : undefined), [db, value])
  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      {value && file.data && (
        <>
          <Thumbnail id={value} kind={file.data.kind} name={file.data.original_name ?? label} round={round} />
          <p className="truncate text-xs text-muted-foreground">{file.data.original_name}</p>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onPress={() => setRequest({ title: label, kinds, onPick: (asset) => onChange(asset.id, asset.kind) })}>
          {value ? "Replace" : "Choose"} {label.toLowerCase()}
        </Button>
        {value && <Button size="sm" variant="ghost" onPress={() => onChange(null)}>Remove {label.toLowerCase()}</Button>}
      </div>
      <MediaPicker request={request} onClose={() => setRequest(null)} />
    </fieldset>
  )
}
