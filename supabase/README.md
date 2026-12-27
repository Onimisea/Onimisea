# Blog backend

| Part | Where |
|---|---|
| Database, access rules, publishing, search | `supabase/migrations` |
| Shared content format, queries, storage, backups | `packages/blog` |
| Upload, preview, publish and delete endpoints | `apps/admin` |
| Keep-alive Worker | `apps/keep-alive` |
| Nightly backup | `.github/workflows/backup.yml` |

## Local development

Needs Docker and Node 22.18 or later.

```sh
npx supabase start
npm run test:local   # resets the local database, then runs every backend test
```

`npm run test:local` deletes all local blog data.

## Admin endpoints

All need `Authorization: Bearer <Supabase access token>` of a staff account.
Everything else (articles, categories, tags, authors, settings) is read and
written directly through Supabase.

| Request | Body | Does |
|---|---|---|
| `POST /api/media` | `type`, `size`, `name?`, `width?`, `height?`, `durationSeconds?` | Returns a one-off upload address |
| `POST /api/media/:id/complete` | | Checks the uploaded file |
| `GET /api/media/:id/url` | | Short-lived address of a private file |
| `POST /api/media/:id/promote` | | Makes an avatar or default social image public |
| `DELETE /api/media/:id` | | Deletes a file nothing uses |
| `POST /api/media/cleanup` | | Removes unused public copies and abandoned uploads |
| `GET /api/articles/:id/preview` | | The working draft and its media |
| `POST /api/articles/:id/publish` | `expectedVersion`, `publishAt?` | Publishes, updates or schedules |
| `POST /api/articles/:id/withdraw` | `expectedVersion`, `action`: `unpublish` or `archive` | Withdraws |

A scheduled article stays scheduled only if `publishAt` is sent again.

## Production setup (once)

1. **Supabase:** create the project. Under Authentication, turn off "Allow new
   users to sign up" and leave the Email provider on. Then
   `npx supabase link` and `npx supabase db push`.
2. **R2:** create `onimisea-media-private`, `onimisea-media-public` and
   `onimisea-backups`. Give only the public bucket a domain
   (`media.onimisea.com`). Add `apps/admin/r2-cors.json` as the private bucket's
   CORS rule. Create one token for the two media buckets, and another for the
   private and backup buckets.
3. **Owner account:** `npm run create-owner -w @workspace/blog`
   (settings in `packages/blog/.env.example`).
4. **Admin:** set the secrets named in `apps/admin/cloudflare.config.ts`, then
   `npm run deploy:production -w admin`.
5. **Keep-alive:** set its two secrets, then
   `npm run deploy:production -w keep-alive`.
6. **Backups:** add the GitHub Actions secrets named in the workflow. For
   `SUPABASE_DB_URL` use the *session pooler* connection string. The schedule
   runs only once the workflow is on the default branch. Run it once by hand
   and do a restore drill before relying on it.

## Restoring

Into a **new, empty** Supabase project, with the settings from
`packages/blog/.env.example`:

```sh
npm run restore -w @workspace/blog -- database
npx supabase link            # the new project
npx supabase migration repair --status applied 20261226000001 20261226000002
npm run restore -w @workspace/blog -- media
```

The dump contains account emails and password hashes. Keep the backup bucket
private.
