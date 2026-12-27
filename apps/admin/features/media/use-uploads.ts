"use client"

import { useRef, useState } from "react"

import { useAdmin } from "../session/context.ts"
import { uploadFile } from "./upload.ts"

export interface UploadItem {
  key: number
  file: File
  percent: number
  error?: string
}

/** Each file has its own progress, cancel and retry. */
export function useUploads(onUploaded: (id: string) => void) {
  const { api } = useAdmin()
  const [items, setItems] = useState<UploadItem[]>([])
  const next = useRef(0)
  const controllers = useRef(new Map<number, AbortController>())

  const update = (key: number, changes: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...changes } : item)))
  const remove = (key: number) => setItems((current) => current.filter((item) => item.key !== key))

  async function start(key: number, file: File) {
    const controller = new AbortController()
    controllers.current.set(key, controller)
    update(key, { percent: 0, error: undefined })
    try {
      const id = await uploadFile(api, file, { signal: controller.signal, progress: (percent) => update(key, { percent }) })
      remove(key)
      onUploaded(id)
    } catch (error) {
      if ((error as Error).name === "AbortError") remove(key)
      else update(key, { error: (error as Error).message })
    }
  }

  return {
    items,
    add(files: Iterable<File>) {
      for (const file of files) {
        const key = next.current++
        setItems((current) => [...current, { key, file, percent: 0 }])
        void start(key, file)
      }
    },
    retry: (item: UploadItem) => void start(item.key, item.file),
    cancel(item: UploadItem) {
      controllers.current.get(item.key)?.abort()
      if (item.error) remove(item.key)
    },
  }
}
