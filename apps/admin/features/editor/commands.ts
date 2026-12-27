// Actions on whole top-level blocks.

import type { Editor, JSONContent } from "@tiptap/core"

/** The block holding the cursor or selection, and where it starts and ends. */
function current(editor: Editor) {
  const { doc, selection } = editor.state
  const index = Math.min(selection.$from.index(0), doc.childCount - 1)
  let from = 0
  for (let at = 0; at < index; at++) from += doc.child(at).nodeSize
  const node = doc.child(index)
  return { index, node, from, to: from + node.nodeSize }
}

/** Swaps with the neighbour and keeps the cursor in the moved block. */
export function moveBlock(editor: Editor, direction: -1 | 1) {
  const { index, node, from, to } = current(editor)
  const { doc, tr, selection } = editor.state
  if (index + direction < 0 || index + direction >= doc.childCount) return
  const offset = selection.from - from
  const target = direction < 0 ? from - doc.child(index - 1).nodeSize : from + doc.child(index + 1).nodeSize
  tr.delete(from, to).insert(target, node)
  editor.view.dispatch(tr)
  editor.commands.setTextSelection(target + offset)
  editor.commands.focus()
}

export function duplicateBlock(editor: Editor) {
  const { node, to } = current(editor)
  editor.chain().focus().insertContentAt(to, node.toJSON()).run()
}

export function deleteBlock(editor: Editor) {
  const { from, to } = current(editor)
  editor.chain().focus().deleteRange({ from, to }).run()
}

/** Puts a new block after the current one, or in place of an empty line. */
export function insertBlock(editor: Editor, block: JSONContent) {
  const { node, from, to } = current(editor)
  const empty = node.type.name === "paragraph" && node.content.size === 0
  editor
    .chain()
    .focus()
    .insertContentAt(empty ? { from, to } : to, block)
    .setTextSelection((empty ? from : to) + 1)
    .run()
}
