import { handle, idFrom, type RouteParams } from "../../../../lib/http.ts"
import { deleteMedia } from "../../../../lib/media.ts"

export async function DELETE(request: Request, params: RouteParams) {
  return handle(request, async (context) =>
    deleteMedia(context, await idFrom(params))
  )
}
