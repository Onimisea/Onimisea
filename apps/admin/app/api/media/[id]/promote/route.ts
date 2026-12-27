import { handle, idFrom, type RouteParams } from "../../../../../lib/http.ts"
import { promote } from "../../../../../lib/media.ts"

export async function POST(request: Request, params: RouteParams) {
  return handle(request, async (context) =>
    promote(context, await idFrom(params))
  )
}
