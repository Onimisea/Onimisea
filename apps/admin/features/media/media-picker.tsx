"use client"

import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import type { MediaKind } from "@workspace/blog/media"

import type { MediaAsset } from "./data.ts"
import { MediaLibrary } from "./media-library.tsx"

export interface PickerRequest {
  title: string
  kinds: MediaKind[]
  onPick: (asset: Pick<MediaAsset, "id" | "kind">) => void
}

export function MediaPicker({ request, onClose }: { request: PickerRequest | null; onClose: () => void }) {
  return (
    <Dialog isOpen={request !== null} onOpenChange={(open) => !open && onClose()} className="max-h-[90svh] overflow-y-auto sm:max-w-4xl">
      <DialogHeader>
        <DialogTitle>{request?.title}</DialogTitle>
      </DialogHeader>
      {request && (
        <MediaLibrary
          kinds={request.kinds}
          actions={(asset) => (
            <Button size="sm" aria-label={`Use ${asset.original_name ?? "file"}`} onPress={() => { request.onPick(asset); onClose() }}>Use</Button>
          )}
        />
      )}
    </Dialog>
  )
}
