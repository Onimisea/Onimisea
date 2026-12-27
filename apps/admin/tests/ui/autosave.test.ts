import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { createAutosave, type SaveState } from "../../features/editor/autosave.ts"

const conflict = Object.assign(new Error("changed"), { code: "PT409" })

describe("autosave", () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  const make = (save = vi.fn(async (_: object, version: number) => version + 1)) => {
    const states: SaveState["status"][] = []
    const autosave = createAutosave({ version: 1, save, delay: 1000, onState: (s) => states.push(s.status) })
    return { autosave, save, states }
  }

  it("waits for a pause, then saves the merged changes", async () => {
    const { autosave, save, states } = make()
    autosave.change({ title: "a" })
    await vi.advanceTimersByTimeAsync(500)
    autosave.change({ excerpt: "b" })
    await vi.advanceTimersByTimeAsync(999)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(save).toHaveBeenCalledExactlyOnceWith({ title: "a", excerpt: "b" }, 1)
    expect(states).toEqual(["unsaved", "unsaved", "saving", "saved"])
    expect(autosave.version()).toBe(2)
  })

  it("never runs two saves at once, and saves what changed meanwhile", async () => {
    let finish!: (version: number) => void
    const save = vi.fn().mockImplementationOnce(() => new Promise<number>((r) => (finish = r))).mockResolvedValue(3)
    const { autosave } = make(save)
    autosave.change({ title: "a" })
    await vi.advanceTimersByTimeAsync(1000)
    autosave.change({ title: "b" })
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).toHaveBeenCalledTimes(1)
    finish(2)
    await vi.advanceTimersByTimeAsync(1000)
    expect(save).toHaveBeenLastCalledWith({ title: "b" }, 2)
  })

  it("flushes at once and reports the saved version", async () => {
    const { autosave } = make()
    autosave.change({ title: "a" })
    await expect(autosave.flush()).resolves.toBe(2)
    await expect(autosave.flush()).resolves.toBe(2)
  })

  it("keeps the changes after a failure and tries again", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(2)
    const { autosave, states } = make(save)
    autosave.change({ title: "a" })
    await vi.advanceTimersByTimeAsync(1000)
    expect(states.at(-1)).toBe("failed")
    expect(autosave.dirty()).toBe(true)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(save).toHaveBeenLastCalledWith({ title: "a" }, 1)
    expect(states.at(-1)).toBe("saved")
  })

  it("stops on a conflict instead of overwriting newer work", async () => {
    const save = vi.fn().mockRejectedValue(conflict)
    const { autosave, states } = make(save)
    autosave.change({ title: "a" })
    await vi.advanceTimersByTimeAsync(1000)
    autosave.change({ title: "b" })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(save).toHaveBeenCalledTimes(1)
    expect(states.at(-1)).toBe("conflict")
    await expect(autosave.flush()).rejects.toThrow()
  })

  it("flush fails when the save fails, and takes a version set by publishing", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(8)
    const { autosave } = make(save)
    autosave.change({ title: "a" })
    await expect(autosave.flush()).rejects.toThrow("offline")
    autosave.setVersion(7)
    await autosave.flush()
    expect(save).toHaveBeenLastCalledWith({ title: "a" }, 7)
    autosave.stop()
  })

  it("reports what is not yet saved, so it can be kept in case of a crash", async () => {
    const pending = vi.fn()
    const autosave = createAutosave<{ title?: string }>({ version: 1, save: async () => 2, delay: 1000, onState: () => {}, onPending: pending })
    autosave.change({ title: "a" })
    expect(pending).toHaveBeenLastCalledWith({ title: "a" }, 1)
    await autosave.flush()
    expect(pending).toHaveBeenLastCalledWith(null, 2)
  })
})
