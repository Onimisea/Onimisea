import { handle, jsonBody } from "../../../lib/http.ts"
import { createUpload } from "../../../lib/media.ts"

/** Authorizes one upload straight to the private bucket. */
export async function POST(request: Request) {
  return handle(
    request,
    async (context) => createUpload(context, await jsonBody(request)),
    201
  )
}
