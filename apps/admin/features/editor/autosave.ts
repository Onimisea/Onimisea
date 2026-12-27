// Saves a draft shortly after typing stops: one save at a time, nothing lost on
// failure, and never over someone else's newer version.

export interface SaveState {
  status: "saved" | "unsaved" | "saving" | "failed" | "conflict"
  savedAt?: Date
  message?: string
}

export type Autosave = ReturnType<typeof createAutosave>

const isConflict = (error: unknown) => (error as { code?: string } | null)?.code === "PT409"

export function createAutosave<Changes extends object>(options: {
  version: number
  save: (changes: Changes, version: number) => Promise<number>
  onState: (state: SaveState) => void
  /** What is still unsaved, and the version it was made against. */
  onPending?: (changes: Changes | null, version: number) => void
  delay?: number
}) {
  const delay = options.delay ?? 1500
  let version = options.version
  let pending: Changes | null = null
  let running: Promise<void> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let conflict: unknown

  const schedule = (wait: number) => {
    clearTimeout(timer)
    timer = setTimeout(() => void save().catch(() => {}), wait)
  }

  async function save(): Promise<void> {
    if (running) {
      await running.catch(() => {})
      return save()
    }
    if (conflict) throw conflict
    if (!pending) return
    const changes = pending
    pending = null
    clearTimeout(timer)
    options.onState({ status: "saving" })
    running = (async () => {
      try {
        version = await options.save(changes, version)
        options.onPending?.(pending, version)
        options.onState(pending ? { status: "unsaved" } : { status: "saved", savedAt: new Date() })
        if (pending) schedule(delay)
      } catch (error) {
        // Newer edits win over the ones that failed to save.
        pending = { ...changes, ...(pending as Changes | null) } as Changes
        const message = error instanceof Error ? error.message : "Could not save"
        if (isConflict(error)) {
          conflict = error
          clearTimeout(timer)
          options.onState({ status: "conflict", message })
        } else {
          options.onState({ status: "failed", message })
          schedule(delay * 5)
        }
        throw error
      } finally {
        running = null
      }
    })()
    return running
  }

  return {
    change(changes: Partial<Changes>) {
      pending = { ...pending, ...changes } as Changes
      options.onPending?.(pending, version)
      if (conflict) return
      options.onState({ status: "unsaved" })
      if (!running) schedule(delay)
    },
    /** Saves now and returns the version to publish. Throws if it cannot. */
    async flush() {
      if (running) await running.catch(() => {})
      await save()
      return version
    },
    version: () => version,
    /** After publishing or restoring, which change the version themselves. */
    setVersion(next: number) {
      version = next
    },
    dirty: () => Boolean(pending || running),
    stop: () => clearTimeout(timer),
  }
}
