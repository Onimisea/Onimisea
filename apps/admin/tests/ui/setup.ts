import { cleanup } from "@testing-library/react"
import { afterEach } from "vitest"

afterEach(cleanup)

// Some tests run without a browser environment.
if (typeof document !== "undefined") {
  // jsdom has no layout; the editor asks for it when moving the cursor.
  const box = () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, x: 0, y: 0, toJSON: () => ({}) })
  Range.prototype.getBoundingClientRect = box as () => DOMRect
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList
  document.elementFromPoint = () => null
}
