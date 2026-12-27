import { checkUpload } from "@workspace/blog/media"

export interface UploadApi {
  createUpload(file: {
    type: string
    size: number
    name: string
    width?: number
    height?: number
    durationSeconds?: number
  }): Promise<{ id: string; uploadUrl: string; headers: Record<string, string> }>
  completeUpload(id: string): Promise<unknown>
}

export interface Dimensions {
  width?: number
  height?: number
  durationSeconds?: number
}

/** Reads size and length from the file in the browser. Failure is not fatal. */
export function measureFile(file: File): Promise<Dimensions> {
  const image = file.type.startsWith("image/")
  if (!image && !file.type.startsWith("video/")) return Promise.resolve({})
  const url = URL.createObjectURL(file)
  return new Promise<Dimensions>((resolve) => {
    const done = (result: Dimensions) => {
      URL.revokeObjectURL(url)
      resolve(result)
    }
    const element = document.createElement(image ? "img" : "video")
    element.onerror = () => done({})
    if (element instanceof HTMLImageElement) {
      element.onload = () => done({ width: element.naturalWidth, height: element.naturalHeight })
    } else {
      element.preload = "metadata"
      element.onloadedmetadata = () =>
        done({ width: element.videoWidth, height: element.videoHeight, durationSeconds: element.duration })
    }
    element.src = url
  })
}

/** Uploads straight to private storage and returns the verified asset's id. */
export async function uploadFile(
  api: UploadApi,
  file: File,
  options: {
    progress?: (percent: number) => void
    signal?: AbortSignal
    createRequest?: () => XMLHttpRequest
    measure?: (file: File) => Promise<Dimensions>
  } = {},
) {
  const check = checkUpload(file.type, file.size)
  if (!check.ok) throw new Error(check.error)
  const size = await (options.measure ?? measureFile)(file)
  options.signal?.throwIfAborted()
  const upload = await api.createUpload({ type: file.type, size: file.size, name: file.name, ...size })
  options.signal?.throwIfAborted()

  // XMLHttpRequest, because fetch cannot report upload progress.
  await new Promise<void>((resolve, reject) => {
    const request = (options.createRequest ?? (() => new XMLHttpRequest()))()
    const failed = () => reject(new Error("The upload failed. Try again"))
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) options.progress?.(Math.round((event.loaded / event.total) * 100))
    }
    request.onload = () => (request.status >= 200 && request.status < 300 ? resolve() : failed())
    request.onerror = failed
    request.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"))
    request.open("PUT", upload.uploadUrl)
    for (const [name, value] of Object.entries(upload.headers)) request.setRequestHeader(name, value)
    options.signal?.addEventListener("abort", () => request.abort(), { once: true })
    request.send(file)
  })

  await api.completeUpload(upload.id)
  return upload.id
}
