import { publishArticle } from "../../../../../lib/articles.ts"
import {
  expectedVersion,
  handle,
  HttpError,
  idFrom,
  jsonBody,
  type RouteParams,
} from "../../../../../lib/http.ts"

/**
 * Publishes, updates or (with publishAt) schedules the working draft. For an
 * article that is still scheduled, send publishAt again to keep it scheduled:
 * leaving it out publishes immediately.
 */
export async function POST(request: Request, params: RouteParams) {
  return handle(request, async (context) => {
    const id = await idFrom(params)
    const body = await jsonBody(request)
    const { publishAt } = body
    if (
      publishAt !== undefined &&
      (typeof publishAt !== "string" || Number.isNaN(Date.parse(publishAt)))
    ) {
      throw new HttpError(422, "publishAt must be a date and time")
    }
    return publishArticle(context, id, expectedVersion(body), publishAt)
  })
}
