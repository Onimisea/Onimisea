import { handle, idFrom, type RouteParams } from "../../../../../lib/http.ts"
import { privateUrl } from "../../../../../lib/media.ts"

export async function GET(request: Request, params: RouteParams) {
  return handle(request, async (context) =>
    privateUrl(context, await idFrom(params))
  )
}
