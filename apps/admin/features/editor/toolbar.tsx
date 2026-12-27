"use client"

import type { Editor } from "@tiptap/core"
import { useEditorState } from "@tiptap/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { Bold, Code, Italic, LinkIcon, List, ListChecks, ListOrdered, Quote, Strikethrough, type LucideIcon } from "lucide-react"
import { useContext, useState } from "react"

import { PickerContext } from "./blocks.tsx"
import { deleteBlock, duplicateBlock, insertBlock, moveBlock } from "./commands.ts"
import { LinkDialog } from "./link-dialog.tsx"

const INSERT = [
  ["image", "Image"], ["video", "Video"], ["gallery", "Gallery"], ["table", "Table"], ["callout", "Callout"],
  ["codeBlock", "Code block"], ["horizontalRule", "Divider"], ["linkCard", "Link card"],
]
const emptyLine = { type: "paragraph" }

export function Toolbar({ editor }: { editor: Editor }) {
  const pick = useContext(PickerContext)
  const [linking, setLinking] = useState(false)
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      level: editor.getAttributes("heading").level ?? 0,
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      strike: editor.isActive("strike"),
      code: editor.isActive("code"),
      link: editor.isActive("link"),
      bulletList: editor.isActive("bulletList"),
      orderedList: editor.isActive("orderedList"),
      taskList: editor.isActive("taskList"),
      blockquote: editor.isActive("blockquote"),
      attribution: (editor.getAttributes("blockquote").attribution as string | null) ?? "",
      codeBlock: editor.isActive("codeBlock"),
      language: (editor.getAttributes("codeBlock").language as string | null) ?? "",
      table: editor.isActive("table"),
    }),
  })
  const chain = () => editor.chain().focus()

  const toggle = (label: string, Icon: LucideIcon, active: boolean, run: () => void) => (
    <Button size="icon" variant={active ? "default" : "ghost"} aria-label={label} aria-pressed={active} preventFocusOnPress onPress={run}>
      <Icon aria-hidden="true" />
    </Button>
  )
  const action = (label: string, run: () => void) => (
    <Button size="sm" variant="ghost" preventFocusOnPress onPress={run}>{label}</Button>
  )

  function insert(type: string) {
    if (type === "image" || type === "video") {
      pick({ title: `Insert ${type}`, kinds: [type], onPick: (asset) => insertBlock(editor, { type, attrs: { mediaId: asset.id, ...(type === "image" && { alt: "" }) } }) })
    } else if (type === "gallery") {
      pick({ title: "First gallery item", kinds: ["image", "video"], onPick: (asset) => insertBlock(editor, { type, content: [{ type: asset.kind, attrs: { mediaId: asset.id, ...(asset.kind === "image" && { alt: "" }) } }] }) })
    } else if (type === "table") {
      chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
    } else if (type === "callout") {
      insertBlock(editor, { type, attrs: { tone: "note" }, content: [emptyLine] })
    } else {
      insertBlock(editor, { type })
    }
  }

  return (
    <div role="toolbar" aria-label="Formatting" className="sticky top-0 z-10 grid gap-2 rounded-t-2xl border-b bg-popover p-2">
      <div className="flex flex-wrap items-center gap-1">
        <NativeSelect size="sm" aria-label="Text style" value={String(state.level)} onChange={(event) => {
          const level = Number(event.target.value) as 0 | 2 | 3 | 4
          void (level ? chain().setHeading({ level }).run() : chain().setParagraph().run())
        }}>
          <NativeSelectOption value="0">Paragraph</NativeSelectOption>
          <NativeSelectOption value="2">Heading</NativeSelectOption>
          <NativeSelectOption value="3">Subheading</NativeSelectOption>
          <NativeSelectOption value="4">Small heading</NativeSelectOption>
        </NativeSelect>
        {toggle("Bold", Bold, state.bold, () => chain().toggleBold().run())}
        {toggle("Italic", Italic, state.italic, () => chain().toggleItalic().run())}
        {toggle("Strikethrough", Strikethrough, state.strike, () => chain().toggleStrike().run())}
        {toggle("Inline code", Code, state.code, () => chain().toggleCode().run())}
        {toggle("Link", LinkIcon, state.link, () => setLinking(true))}
        {toggle("Bulleted list", List, state.bulletList, () => chain().toggleBulletList().run())}
        {toggle("Numbered list", ListOrdered, state.orderedList, () => chain().toggleOrderedList().run())}
        {toggle("Checklist", ListChecks, state.taskList, () => chain().toggleTaskList().run())}
        {toggle("Quote", Quote, state.blockquote, () => chain().toggleBlockquote().run())}
        <NativeSelect size="sm" aria-label="Insert block" value="" onChange={(event) => insert(event.target.value)}>
          <NativeSelectOption value="">Insert…</NativeSelectOption>
          {INSERT.map(([value, label]) => <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {action("Undo", () => chain().undo().run())}
        {action("Redo", () => chain().redo().run())}
        {action("Move up", () => moveBlock(editor, -1))}
        {action("Move down", () => moveBlock(editor, 1))}
        {action("Duplicate block", () => duplicateBlock(editor))}
        {action("Delete block", () => deleteBlock(editor))}
      </div>
      {state.table && (
        <div role="group" aria-label="Table" className="flex flex-wrap gap-1">
          {action("Add row", () => chain().addRowAfter().run())}
          {action("Add column", () => chain().addColumnAfter().run())}
          {action("Delete row", () => chain().deleteRow().run())}
          {action("Delete column", () => chain().deleteColumn().run())}
          {action("Header row", () => chain().toggleHeaderRow().run())}
          {action("Delete table", () => chain().deleteTable().run())}
        </div>
      )}
      {state.blockquote && (
        <Input aria-label="Quote source" placeholder="Who said it (optional)" maxLength={200} value={state.attribution}
          onChange={(event) => editor.commands.updateAttributes("blockquote", { attribution: event.target.value })} />
      )}
      {state.codeBlock && (
        <Input aria-label="Code language" placeholder="Language, such as ts" maxLength={40} value={state.language}
          onChange={(event) => editor.commands.updateAttributes("codeBlock", { language: event.target.value })} />
      )}
      <LinkDialog editor={editor} isOpen={linking} onClose={() => setLinking(false)} />
    </div>
  )
}
