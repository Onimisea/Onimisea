// Every handler goes through `handle`: it admits editors only, and turns
// failures into responses that reveal nothing internal.

import {
  createUserClient,
  DatabaseError,
  type BlogClient,
} from "@workspace/blog/client"
import { createStorage, type Storage } from "@workspace/blog/storage"

import { env } from "./env.ts"

export interface Context {
  /** Acts as the signed-in editor, under the database's own rules. */
  db: BlogClient
  storage: Storage
  privateBucket: string
  publicBucket: string
}

export interface RouteParams {
  params: Promise<{ id: string }>
}

export class HttpError extends Error {
  status: number
  details?: string[]
  constructor(status: number, message: string, details?: string[]) {
    super(message)
    this.status = status
    this.details = details
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function idFrom({ params }: RouteParams) {
  const { id } = await params
  if (!UUID.test(id)) throw new HttpError(422, "Invalid identifier")
  return id
}

export async function jsonBody(
  request: Request
): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null)
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new HttpError(422, "Send a JSON object")
  }
  return body as Record<string, unknown>
}

export function expectedVersion(body: Record<string, unknown>) {
  const version = body.expectedVersion
  if (!Number.isInteger(version) || (version as number) < 1) {
    throw new HttpError(422, "expectedVersion is required")
  }
  return version as number
}

const DATABASE_STATUS: Record<string, number> = {
  PT404: 404,
  PT409: 409,
  PT422: 422,
  "42501": 403,
  "23503": 409, // still referenced, or refers to something missing
  "23505": 409,
  "23514": 422,
  "22007": 422, // unreadable date
  "22P02": 422,
}

const reply = (body: unknown, status: number) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  })

async function authorize(request: Request): Promise<Context> {
  const token = /^Bearer (.+)$/i.exec(
    request.headers.get("authorization") ?? ""
  )?.[1]
  if (!token) throw new HttpError(401, "Sign in first")
  const settings = env()
  const db = createUserClient(
    settings.supabaseUrl,
    settings.supabaseAnonKey,
    token
  )
  const { data, error, status } = await db.rpc("is_staff")
  if (status === 401)
    throw new HttpError(401, "Your session has ended. Sign in again")
  if (error) throw new DatabaseError(error)
  if (data !== true) throw new HttpError(403, "Editorial access required")
  return {
    db,
    storage: createStorage(settings.storage),
    privateBucket: settings.privateBucket,
    publicBucket: settings.publicBucket,
  }
}

export async function handle(
  request: Request,
  run: (context: Context) => Promise<unknown>,
  success = 200
) {
  try {
    return reply(await run(await authorize(request)), success)
  } catch (error) {
    if (error instanceof HttpError) {
      return reply(
        { error: error.message, details: error.details },
        error.status
      )
    }
    if (error instanceof DatabaseError && DATABASE_STATUS[error.code]) {
      return reply({ error: error.message }, DATABASE_STATUS[error.code]!)
    }
    console.error(error)
    return reply({ error: "Something went wrong. Try again" }, 500)
  }
}
