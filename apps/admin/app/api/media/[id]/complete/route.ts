import { handle, idFrom, type RouteParams } from "../../../../../lib/http.ts"
import { completeUpload } from "../../../../../lib/media.ts"

export async function POST(request: Request, params: RouteParams) {
  return handle(request, async (context) =>
    completeUpload(context, await idFrom(params))
  )
}
