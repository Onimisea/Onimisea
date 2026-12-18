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

## Production deployment

The Home app deploys to `onimisea.com` and `www.onimisea.com` through Cloudflare
Workers Builds. Connect the existing `onimisea-marketing` Worker to `Onimisea/Onimisea` and set
the production branch to `main`. Disable preview builds.

| Workers Builds setting | Value |
| --- | --- |
| Root directory | `/` |
| Build variable | `NODE_VERSION=24.22.1` |
| Build command | `npm run lint && npm run typecheck` |
| Deploy command | `npm run deploy:production --workspace home` |

The deploy command compiles Home with Vinext and uploads the prebuilt Worker.
After pushing to `main`, check the Workers Builds result on the GitHub commit and
confirm that both production hostnames serve the Home app.
