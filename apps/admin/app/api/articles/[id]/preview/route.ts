import { previewArticle } from "../../../../../lib/articles.ts"
import { handle, idFrom, type RouteParams } from "../../../../../lib/http.ts"

export async function GET(request: Request, params: RouteParams) {
  return handle(request, async (context) =>
    previewArticle(context, await idFrom(params))
  )
}
