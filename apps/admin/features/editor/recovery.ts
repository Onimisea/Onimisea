// Unsaved work is also kept in this browser, in case a save never gets through.

import type { DraftChanges } from "../articles/data.ts"

const key = (id: string) => `onimisea-draft:${id}`

export function keep(id: string, changes: DraftChanges | null, version: number) {
  try {
    if (changes) localStorage.setItem(key(id), JSON.stringify({ version, changes }))
    else localStorage.removeItem(key(id))
  } catch {
    // Storage full or unavailable: the server copy is still the main one.
  }
}

/** Kept changes, only if they were made against the version now stored. */
export function recover(id: string, version: number): DraftChanges | null {
  try {
    const kept = JSON.parse(localStorage.getItem(key(id)) ?? "null") as { version: number; changes: DraftChanges } | null
    return kept?.version === version ? kept.changes : null
  } catch {
    return null
  }
}

export const forget = (id: string) => keep(id, null, 0)
