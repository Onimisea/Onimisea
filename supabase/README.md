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

## Try the admin on your computer

With Docker running, from `fe/`:

```sh
npm run setup:local    # database, storage, settings and a local sign-in
npm run dev            # admin http://localhost:3001, blog http://localhost:3000/blog
```

Sign in with `owner@example.test` / `Local-only-password-1`. Nothing goes online.
Stop with Ctrl+C, then `npx supabase stop`.

To sign in with your own email instead, run `npm run create-admin`.

## Production setup (once)

1. **Supabase:** create the project. Under Authentication, turn off "Allow new
   users to sign up" and leave the Email provider on. Set the minimum
   password length to 8, requiring lowercase, uppercase, digits and symbols. Then
   `npx supabase login`, `npx supabase link --project-ref <project-ref>`,
   `npx supabase db push --dry-run`, then `npx supabase db push`. Check that
   the dry run lists only the intended blog migrations before applying them.
2. **R2:** use the existing `onimisea-media` bucket for all blog media and a
   separate private `onimisea-backups` bucket for backups. Keep public access
   and custom domains disabled on the media bucket. Published copies live
   under `published/`; the admin serves them only after an anonymous Supabase
   access check. Add `apps/admin/r2-cors.json` as the media bucket's CORS rule.
   Create one object read/write token scoped to the media bucket and another
   scoped to the media and backup buckets for backups.
3. **Owner account:** `npm run create-admin -- --live`
4. **Admin:** create a private JSON secrets file outside the repository, with
   `SUPABASE_URL`, `SUPABASE_ANON_KEY` (the publishable key), `R2_ENDPOINT`
   (account S3 endpoint without the bucket), `R2_ACCESS_KEY_ID` and
   `R2_SECRET_ACCESS_KEY`. Never put the service role key in it. Restrict its
   permissions and use a bucket-scoped R2 token. In Cloudflare Workers Builds,
   create `onimisea-admin` from the existing `Onimisea/Onimisea` GitHub repository
   when `main` contains `apps/admin`. Set the root directory to `/`, production
   branch to `main`, build command `npm run lint && npm run typecheck`, deploy
   command `npm run deploy:production --workspace admin`, and disable preview builds.
   Use `NODE_VERSION=24.22.1` and encrypt the contents of the private JSON file
   as the build variable `ADMIN_SECRETS_JSON`. The deploy script uploads the five
   runtime secrets. Never use `apps/admin/.env` (local settings) in production.
   After deployment, open `https://admin.onimisea.com`, sign in, upload a test
   file and verify that a draft file cannot be read without authorization.
5. **Keep-alive:** set its two secrets, then
   `npm run deploy:production -w keep-alive`.
6. **Website blog:** in the website's Cloudflare build settings, add the build
   variables `SUPABASE_URL`, `SUPABASE_ANON_KEY` (the public key, never the
   service role key) and `MEDIA_URL` (`https://admin.onimisea.com/api/public-media`).
7. **Backups:** add the GitHub Actions secrets named in the workflow. For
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
