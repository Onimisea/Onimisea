"use client"

import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { useAdmin } from "../session/context.ts"
import { Confirm, ErrorNotice, PageHeader } from "../shared/ui.tsx"
import { useAction } from "../shared/use-data.ts"
import type { MediaAsset } from "./data.ts"
import { MediaLibrary } from "./media-library.tsx"

export function MediaScreen() {
  const { api } = useAdmin()
  const action = useAction()
  const [doomed, setDoomed] = useState<MediaAsset | null>(null)
  const [changes, setChanges] = useState(0)
  const [message, setMessage] = useState("")

  const remove = (asset: MediaAsset) =>
    action.run(async () => {
      await api.deleteMedia(asset.id).catch((error: { status?: number }) => {
        if (error.status !== 409) throw error
        throw new Error("This file is still used by an article or setting, including saved history")
      })
      setChanges((value) => value + 1)
    })

  return (
    <>
      <PageHeader title="Media">
        <Button
          variant="outline"
          isDisabled={action.pending}
          onPress={() => void action.run(async () => {
            const result = await api.cleanup()
            setMessage(`Removed ${result.withdrawn} unused public copies and ${result.abandoned} unfinished uploads`)
            setChanges((value) => value + 1)
          })}
        >
          Clean up unused files
        </Button>
      </PageHeader>
      <ErrorNotice error={action.error} />
      {message && <p role="status" className="text-sm">{message}</p>}
      <MediaLibrary
        reloadKey={changes}
        actions={(asset) => (
          <Button size="sm" variant="destructive" aria-label={`Delete ${asset.original_name ?? "file"}`} onPress={() => setDoomed(asset)}>Delete</Button>
        )}
      />
      <Confirm
        isOpen={doomed !== null}
        onOpenChange={(open) => !open && setDoomed(null)}
        title="Delete this file?"
        body={`${doomed?.original_name ?? "The file"} will be removed for good.`}
        action="Delete"
        onConfirm={() => doomed && void remove(doomed)}
      />
    </>
  )
}
