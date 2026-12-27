// The editor's schema. It matches the backend's content format exactly: what
// is not listed here cannot be typed or pasted into an article.

import { Extension, Node, mergeAttributes, type Extensions } from "@tiptap/core"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import { TableKit } from "@tiptap/extension-table"
import { Plugin } from "@tiptap/pm/state"
import StarterKit from "@tiptap/starter-kit"
import { isSafeUrl } from "@workspace/blog/content"

const BLOCKS = [
  "paragraph", "heading", "bulletList", "orderedList", "taskList", "blockquote", "callout",
  "codeBlock", "horizontalRule", "image", "video", "gallery", "table", "linkCard",
]

/** A node attribute that survives copy and paste through a data attribute. */
function attribute(name: string, fallback: unknown = null) {
  const data = `data-${name.toLowerCase()}`
  return {
    default: fallback,
    parseHTML: (element: HTMLElement) => element.getAttribute(data) ?? fallback,
    renderHTML: (attributes: Record<string, unknown>) =>
      attributes[name] == null ? {} : { [data]: String(attributes[name]) },
  }
}

const attributes = (...names: string[]) => Object.fromEntries(names.map((name) => [name, attribute(name)]))

/** Gives every top-level block its own identifier, once. */
const blockIds = () =>
  new Plugin({
  appendTransaction(transactions, _old, state) {
    if (!transactions.some((transaction) => transaction.docChanged)) return null
    const used = new Set<string>()
    const tr = state.tr
    state.doc.forEach((node, offset) => {
      if (!BLOCKS.includes(node.type.name)) return
      let id = node.attrs.id as string | null
      if (!id || used.has(id)) {
        id = crypto.randomUUID().slice(0, 12)
        tr.setNodeAttribute(offset, "id", id)
      }
      used.add(id)
    })
    return tr.docChanged ? tr.setMeta("addToHistory", false) : null
  },
})

const BlockAttributes = Extension.create({
  name: "blockAttributes",
  addProseMirrorPlugins: () => [blockIds()],
  addGlobalAttributes: () => [
    { types: BLOCKS, attributes: { id: attribute("id") } },
    { types: ["blockquote"], attributes: { attribution: attribute("attribution") } },
  ],
})

function block(name: string, options: { content?: string; names?: string[]; extra?: object }) {
  return Node.create({
    name,
    group: "block",
    content: options.content,
    atom: !options.content,
    draggable: true,
    defining: true,
    addAttributes: () => ({ ...attributes(...(options.names ?? [])), ...options.extra }),
    parseHTML: () => [{ tag: `div[data-block="${name}"]` }],
    renderHTML: ({ HTMLAttributes }) => {
      const merged = mergeAttributes(HTMLAttributes, { "data-block": name })
      return options.content ? ["div", merged, 0] : ["div", merged]
    },
  })
}

export const Callout = block("callout", { content: "block+", extra: { tone: attribute("tone", "note") } })
export const ImageBlock = block("image", { names: ["mediaId", "alt", "caption", "align", "href"] })
export const VideoBlock = block("video", { names: ["mediaId", "posterId", "captionsId", "caption", "transcript"] })
export const Gallery = block("gallery", { content: "(image | video)+" })
export const LinkCard = block("linkCard", { names: ["href", "title", "description"] })

/** `views` swaps in the React versions of the custom blocks. */
export function editorExtensions(views: Extensions = [Callout, ImageBlock, VideoBlock, Gallery, LinkCard]): Extensions {
  return [
    StarterKit.configure({
      // The design system never underlines.
      underline: false,
      heading: { levels: [2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        isAllowedUri: (url) => isSafeUrl(url),
      },
    }),
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: false } }),
    BlockAttributes,
    ...views,
  ]
}
