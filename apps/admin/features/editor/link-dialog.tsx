"use client"

import type { Editor } from "@tiptap/core"
import { Button } from "@workspace/ui/components/button"
import { Dialog, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Input } from "@workspace/ui/components/input"
import { isSafeUrl } from "@workspace/blog/content"
import { useState, type FormEvent } from "react"

import { Field } from "../shared/ui.tsx"

function LinkForm({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [href, setHref] = useState<string>(editor.getAttributes("link").href ?? "")
  const [error, setError] = useState("")

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!isSafeUrl(href)) return setError("Use an address starting with https://, mailto:, / or #")
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run()
    onClose()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <Field label="Web address">{(id) => <Input id={id} value={href} onChange={(event) => setHref(event.target.value)} autoFocus />}</Field>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit">Apply</Button>
        {editor.isActive("link") && <Button variant="outline" onPress={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); onClose() }}>Remove link</Button>}
      </div>
    </form>
  )
}

export function LinkDialog({ editor, isOpen, onClose }: { editor: Editor; isOpen: boolean; onClose: () => void }) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogHeader><DialogTitle>Link</DialogTitle></DialogHeader>
      <LinkForm editor={editor} onClose={onClose} />
    </Dialog>
  )
}
