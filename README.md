# shadcn/ui monorepo template

This is a Next.js monorepo template with shadcn/ui.

## Adding components

Run this command from the monorepo root to add a component to the `home` app.

```bash
npx shadcn@latest add button -c apps/home
```

This will place the ui components in the `packages/ui/src/components` directory.

## Using components

To use the components in your app, import them from the `ui` package.

```tsx
import { Button } from "@workspace/ui/components/button";
```

## Shared site icons

The favicon, device icons, and web manifest live in `packages/ui/assets/icons`.
For each app, link its `public/icons` directory to that folder and use
`siteIconMetadata` from `@workspace/ui/lib/site-icons` in the root layout.

## Blog admin

The admin (`apps/admin`) manages the blog. To run it on your computer, start
Docker, then from this folder:

```bash
npm run setup:local   # local database, storage, settings and a test account
npm run dev           # website on http://localhost:3000, admin on http://localhost:3001
```

The test account is `owner@example.test` with password `Local-only-password-1`.
It exists only on your computer.

Run `setup:local` again after `npx supabase stop`, restarting your computer or
Docker, or `npm run test:local`.

## Creating an admin account

Nobody can sign up through the admin. Accounts are created with a command that
asks for an email and password.

A password needs at least 8 characters with an uppercase letter, a lowercase
letter, a number and a symbol.

On your computer, after `npm run setup:local`:

```bash
npm run create-admin
```

Then sign in at http://localhost:3001.

For the live admin:

```bash
npm run create-admin -- --live
```

The command automatically targets Onimisea's production Supabase project and
retrieves the required privileged API key using your authenticated Supabase CLI
session. It only asks for your email and password. If you are not already
signed in to the CLI, run `npx supabase login` once. No keys are printed or
saved by the command.

`npm run test:local` resets the local database, which removes accounts you
created there. The admin has no change-password screen yet.

## Resetting an admin password

To reset an existing local owner's password, run `npm run reset-admin`.
For the production admin, run:

```bash
npm run reset-admin -- --live
```

Enter the existing owner email and new password twice. Both password entries
are hidden. Production credentials are resolved automatically using the same
Supabase CLI session as `create-admin`. Confirm by typing `RESET`. The command
verifies that the account is an existing owner and updates only its password;
it does not create, delete or promote an account. After a successful reset,
sign in at https://admin.onimisea.com.

Run `npm run test:admin` to test the admin command's credential resolution
without connecting to production.

## Putting your local posts on the live blog

Once the live blog is set up (see [supabase/README.md](supabase/README.md)),
with local Supabase running:

```bash
npm run copy-posts
```

It asks for the live admin address, the Supabase project URL and public key, and
your admin email and password. It copies every published post with its pictures
and videos. Running it again skips posts that are already live. Publication
dates become the day of copying. The sitemap, article data and share pictures
then come from the posts themselves, with nothing more to do.

## Production deployment

Home and Admin deploy through Cloudflare Workers Builds from the same GitHub
repository, `Onimisea/Onimisea`, on the production branch `main`. Disable
preview builds on both Workers.

| Workers Builds setting | Value |
| --- | --- |
| Root directory | `/` |
| Build variable | `NODE_VERSION=24.22.1` |
| Build command | `npm run lint && npm run typecheck` |
| Home Worker | `onimisea-marketing` (`onimisea.com`, `www.onimisea.com`) |
| Home deploy command | `npm run deploy:production --workspace home` |
| Admin Worker | `onimisea-admin` (`admin.onimisea.com`) |
| Admin deploy command | `npm run deploy:production --workspace admin` |
| Admin encrypted build variable | `ADMIN_SECRETS_JSON` (contents of the private production secrets JSON file) |

The deploy commands compile each app with Vinext and upload its prebuilt Worker.
The admin deployment passes only the required runtime secrets to Cloudflare,
through an ephemeral private file that is removed after deployment. Do not commit
the production secrets file or put a Supabase secret/service-role key in it.
Create the Admin Worker from GitHub only once `main` contains `apps/admin`.
After pushing to `main`, check both Workers Builds results on the GitHub commit
and confirm the production hostnames serve their corresponding apps.

### Sera browser voice

All Ask Sera buttons and the fixed voice launcher open the single non-modal root-layout voice panel. The browser calls
Retell using the domain-restricted public key in `apps/home/lib/sera-session.ts`
and the tested, published agent version; no Retell private API key is shipped.
<<<<<<< HEAD
The collapsed launcher expands after five seconds on every newly loaded document (including a refresh in the same tab) and plays the captured Cimo welcome from the published V2 agent, “Hi, I’m Sera. What brings you here today?”, from `apps/home/public/audio/sera-cimo-welcome.wav`. Playback never activates the microphone or creates a Retell call. If the browser denies autoplay, it retries the same recording on the first permitted trusted page gesture, without adding a second playback button or activating the microphone. The five-second greeting cannot be guaranteed in browsers that do not allow audible autoplay before a user gesture. Starting a voice conversation stops the recording before Retell connects; closing the panel stops playback and prevents automatic reopening within the currently loaded document. The visitor must select Ready to talk before a live call is created. The published V3 Retell agent starts the live conversation with a follow-up question about managed services, products, engineering work, blog summaries or other interests, rather than repeating the website greeting. Stop voice and closing the panel end the session. The SDK transcript
stream is disabled; transient remote-audio amplitudes drive the speech indicator and an expanding full-width waveform, with no audio samples retained by the visualizer. The same waveform follows the playback position of the public Cimo welcome recording without modifying browser playback. Reduced-motion mode shows a static indicator.
=======
The collapsed launcher expands once per tab visit after five seconds and never substitutes a browser-generated voice. The visitor must toggle Start voice before a call is created; Retell supplies Sera’s configured Cimo voice and welcome message. Stop voice and closing the panel end the session. The SDK transcript
stream is disabled. The SDK's remote-track Web Audio `AnalyserNode` provides
transient frequency and volume data for the audio visualiser, including the
welcome message. The wave expands on the first audible greeting/response,
rests during silence and listening, and contracts when the session ends. It
never monitors microphone audio or retains waveform/PCM data. Reduced-motion
users retain the compact icon and text status.
>>>>>>> 9924ddd (Visualise Sera's live remote voice spectrum)
Site attribution is limited to the source pathname and three validated UTM labels.

Production uses the Retell public key restricted to `onimisea.com` and
`www.onimisea.com` with fraud protection. The UI caps its own sessions at ten
minutes; it is not a server-enforced abuse limit. Configure provider-side limits,
reCAPTCHA credentials, and billing alerts before scaling traffic. Do not use the
production key for localhost testing; configure a separate development key and
agent if needed. To disable web calling in an emergency, revoke the dedicated
website key in Retell and restore the previous Home Worker deployment.
