<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Onimisea frontend

- `apps/home` is the current Next.js app. Keep app-specific routes, layouts, and features in their owning app. Put reusable UI, design tokens, and shared PostCSS configuration in `packages/ui`.
- Use npm workspaces and the root scripts for commands that span packages. Add shared UI dependencies to `@workspace/ui` and app-specific dependencies to the app that uses them.

## Visual design

- Follow the [Onimisea Design System](../docs/DESIGN.md). Read the relevant sections and inspect comparable screens and shared components before changing UI.
- Use a white page canvas with dark site chrome. Reuse semantic colours, typography, spacing, shape, and component variants from the [shared stylesheet](packages/ui/src/styles/globals.css), including for interaction, loading, empty, and error states.
- Import `@workspace/ui/globals.css` in each app's root layout and reuse `@workspace/ui/postcss.config` for Tailwind processing. Define shared tokens in the UI package so apps can use the same values.
- Use the palette names Solar Gold and Solar Orange for the warm brand colours.

## UI components

- Check `@workspace/ui` first, then search the official shadcn/ui registry and documentation for a suitable React Aria component. Compose existing components for feature-specific UI. Run the shadcn CLI from the monorepo root with the target app, for example `npx shadcn@latest add dialog -c apps/home`.
- Use semantic HTML for document structure and native behaviours. Use Next.js `Link` for internal navigation and `Image` for images that benefit from framework optimisation.

## Brand typography

- Use Nunito Sans through `font-sans` for body copy, navigation, labels, forms, tables, and buttons. Use Plus Jakarta Sans through `font-heading` for headings and display text. Use Geist Mono through `font-mono` for code, commands, and technical identifiers.
- Apply the shared typography to every app and state, including sign-in, dialogs, notifications, and error pages. Keep font imports and font stacks in the shared UI stylesheet.

## Buttons

- Use the [shared Button and LinkButton](packages/ui/src/components/button.tsx). Choose the variant and size that match the action's role. Use `Button` for actions and form submissions and `LinkButton` for links styled as buttons.
- Never use arrow icons or arrow characters in CTAs, buttons, or links.
- Never use underlines in the UI, including for link hover and focus states.
- Style equivalent actions consistently across pages, forms, drawers, and dialogs. Keep local classes focused on placement and responsive layout. Update shared variants when an interaction state needs to change across the project.

## App layouts

- Keep providers and repeated page chrome in the owning app's root or route-group layout. When an app has a shared dashboard shell, reuse it for signed-in pages and pass page-specific content and navigation state through its interface.

## Responsive design

- Build mobile-first with the [shared viewport breakpoints](../docs/DESIGN.md#71-responsive-breakpoints). Verify affected layouts at the relevant breakpoints and nearby widths, including keyboard focus and horizontal overflow.
- Apply the shared `site-content` width rule to every page section, including the header, main content, and footer. Reuse the enclosing `site-content` container when a section already sits within one. The utility sets `width: 90%`, `min-width: min(90%, 1440px)`, `max-width: 1440px`, and `margin: 0 auto`.
- Give screens room to adapt using fluid layouts and Tailwind responsive utilities. Add or change shared breakpoints in `packages/ui/src/styles/globals.css` and record those changes in the design system.

## Code and project structure

- Prefer the simplest implementation that meets the requirement. Organise related code by feature or domain and compose independent components through explicit, typed interfaces.
- Use Tailwind utilities for component styling. Keep shared tokens, theme definitions, and global base styles in the shared stylesheet.

## Test-driven development and coverage

- For behaviour changes, write a failing test for the expected behaviour, implement the smallest fix, then refactor with the tests passing. Cover critical flows, regressions, edge cases, error states, and security boundaries. Aim for at least 95% meaningful coverage where coverage is measured.
- Run the relevant tests and verify the change with `npm run lint`, `npm run typecheck`, and `npm run build` as applicable.

## Animation

- Use Tailwind transitions for simple interaction feedback. For motion that needs orchestration, use Framer Motion for component transitions and GSAP for coordinated timelines.
- Respect reduced-motion preferences. Keep animations responsive and verify rendering performance on representative devices.
