import { handle } from "../../../../lib/http.ts"
import { cleanup } from "../../../../lib/media.ts"

export async function POST(request: Request) {
  return handle(request, cleanup)
}
