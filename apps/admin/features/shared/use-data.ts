"use client"

import { useCallback, useEffect, useState, type DependencyList } from "react"

/** Loads on mount and when `keys` change. A late answer never replaces a newer one. */
export function useData<T>(load: () => Promise<T>, keys: DependencyList) {
  const [state, setState] = useState<{ data?: T; error?: Error; loading: boolean }>({ loading: true })
  const [round, setRound] = useState(0)

  useEffect(() => {
    let current = true
    setState((previous) => ({ data: previous.data, loading: true }))
    load().then(
      (data) => current && setState({ data, loading: false }),
      (error: unknown) => current && setState({ error: error as Error, loading: false }),
    )
    return () => {
      current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `keys` names what `load` reads
  }, [...keys, round])

  return { ...state, reload: useCallback(() => setRound((value) => value + 1), []) }
}

/** Runs one change at a time and keeps its outcome for display. */
export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setPending(true)
    setError(null)
    try {
      await action()
      return true
    } catch (failure) {
      setError(failure as Error)
      return false
    } finally {
      setPending(false)
    }
  }, [])
  return { pending, error, run }
}
