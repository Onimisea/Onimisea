import { withdrawArticle } from "../../../../../lib/articles.ts"
import {
  expectedVersion,
  handle,
  idFrom,
  jsonBody,
  type RouteParams,
} from "../../../../../lib/http.ts"

export async function POST(request: Request, params: RouteParams) {
  return handle(request, async (context) => {
    const id = await idFrom(params)
    const body = await jsonBody(request)
    return withdrawArticle(context, id, expectedVersion(body), body.action)
  })
}
