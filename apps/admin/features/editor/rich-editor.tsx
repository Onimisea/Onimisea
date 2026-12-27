"use client"

import type { Editor } from "@tiptap/core"
import { EditorContent, useEditor } from "@tiptap/react"
import type { ContentDocument } from "@workspace/blog/content"
import { useEffect, useState } from "react"

import { MediaPicker, type PickerRequest } from "../media/media-picker.tsx"
import { blockViews, PickerContext } from "./blocks.tsx"
import { toDocument } from "./document.ts"
import { editorExtensions } from "./extensions.ts"
import { Toolbar } from "./toolbar.tsx"

// The writing area mirrors the published typography.
const PROSE = [
  "min-h-96 p-4 text-base/7 break-words outline-none md:p-6",
  "[&_p]:my-2 [&_h2]:mt-6 [&_h2]:text-2xl [&_h2]:font-bold [&_h3]:mt-4 [&_h3]:text-xl [&_h3]:font-bold [&_h4]:mt-3 [&_h4]:font-bold",
  "[&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_ul[data-type=taskList]]:list-none [&_ul[data-type=taskList]]:pl-0 [&_li[data-checked]]:flex [&_li[data-checked]]:gap-3 [&_li[data-checked]>div]:flex-1",
  "[&_blockquote]:border-l-4 [&_blockquote]:border-solar-orange [&_blockquote]:pl-4 [&_blockquote]:italic",
  "[&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-muted [&_pre]:p-4 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1",
  "[&_a]:font-semibold [&_a]:text-solar-orange [&_hr]:my-6",
  "[&_.tableWrapper]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_td]:min-w-32 [&_td]:border [&_td]:p-2 [&_td]:align-top [&_th]:min-w-32 [&_th]:border [&_th]:bg-muted [&_th]:p-2 [&_th]:text-left [&_.selectedCell]:bg-secondary",
].join(" ")

export function RichEditor({ content, onChange, onReady }: {
  content: ContentDocument
  onChange: (document: ContentDocument) => void
  onReady?: (editor: Editor) => void
}) {
  const [request, setRequest] = useState<PickerRequest | null>(null)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: editorExtensions(blockViews),
    content,
    editorProps: { attributes: { class: PROSE, role: "textbox", "aria-label": "Article body", "aria-multiline": "true" } },
    onUpdate: ({ editor }) => onChange(toDocument(editor.getJSON())),
  })

  useEffect(() => {
    if (editor) onReady?.(editor)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the editor is created
  }, [editor])

  if (!editor) return null
  return (
    <PickerContext.Provider value={setRequest}>
      <div data-editor data-filled={editor.isEmpty ? undefined : true} className="min-w-0 rounded-2xl border">
        <Toolbar editor={editor} />
        <EditorContent editor={editor} />
      </div>
      <MediaPicker request={request} onClose={() => setRequest(null)} />
    </PickerContext.Provider>
  )
}
