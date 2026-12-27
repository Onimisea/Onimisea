import type { ContentDocument, ContentNode } from "@workspace/blog/content"

const withoutEmpty = (attrs: Record<string, unknown> | undefined) => {
  const kept = Object.entries(attrs ?? {}).filter(([, value]) => value !== null && value !== undefined)
  return kept.length ? Object.fromEntries(kept) : undefined
}

function clean(node: ContentNode): ContentNode {
  const result: ContentNode = { type: node.type }
  const attrs = withoutEmpty(node.attrs)
  if (attrs) result.attrs = attrs
  if (node.text !== undefined) result.text = node.text
  if (node.marks) {
    result.marks = node.marks.map((mark) => {
      const markAttrs = withoutEmpty(mark.attrs)
      return markAttrs ? { type: mark.type, attrs: markAttrs } : { type: mark.type }
    })
  }
  if (node.content) result.content = node.content.map(clean)
  return result
}

const isBlank = (node: ContentNode) => node.type === "paragraph" && !node.content?.length

/** Turns the editor's output into the stored format. */
export function toDocument(json: unknown): ContentDocument {
  const content = ((json as ContentDocument).content ?? []).map(clean)
  while (content.length && isBlank(content.at(-1)!)) content.pop()
  const used = new Set<unknown>()
  return {
    type: "doc",
    content: content.map((node) => {
      let id = node.attrs?.id
      if (!id || used.has(id)) id = crypto.randomUUID().slice(0, 12)
      used.add(id)
      return { ...node, attrs: { ...node.attrs, id } }
    }),
  }
}

export function wordCount(document: ContentDocument): number {
  const words: string[] = []
  const visit = (node: ContentNode) => {
    // Text nodes split by formatting are one run of words.
    if (node.content) {
      words.push(node.content.map((child) => child.text ?? " ").join(""))
      node.content.forEach(visit)
    }
  }
  document.content.forEach(visit)
  return words.join(" ").split(/\s+/).filter(Boolean).length
}
