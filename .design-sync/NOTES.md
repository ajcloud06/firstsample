# Sync notes for ajcloud.manager (booking-platform-frontend)

## Repo shape

This is NOT a published component-library package — `frontend/` is a full
booking-platform application (Vite, plain JS/JSX, no TypeScript, no
Storybook). The only reusable UI primitives live at
`frontend/src/components/ui/` (Badge, Button, Calendar, Card, ThemeToggle,
Toast) and are consumed internally by the app; there's no `dist/` library
build and no `.d.ts`.

## What was added to make the sync possible

- `frontend/.design-sync-entry.mjs` — synthetic entry point. The converter
  needs a dist entry (or a src/ synth) with named exports; these components
  are all `export default`, so a plain `export *` synth (the converter's
  built-in fallback) would silently produce zero exports. This hand-written
  file re-exports each component by name, plus `ThemeProvider` (needed so
  `ThemeToggle`'s preview can mount without crashing on missing context).
  Pointed at via `cfg.entry`.
- `frontend/jsconfig.json` — adds the `@/* -> ./src/*` path alias so esbuild
  (via `cfg.tsconfig` + the converter's tsconfig-paths plugin) can resolve
  the `@/utils/cn.js`, `@/styles/ui/*.css`, `@/contexts/ThemeContext.jsx`
  imports used inside the component files. Vite already has this alias
  configured for its own dev/build; jsconfig.json is the standard way to
  expose the same alias to other tooling (also improves editor IntelliSense
  as a side benefit). Does not affect the app's runtime behavior.
- `cfg.dtsPropsFor` — hand-written prop interfaces for all 6 components,
  transcribed directly from each component's existing JSDoc `@param` comments
  (no invented props). There's no TypeScript in this repo, so automatic
  `.d.ts` extraction isn't possible.

## Re-sync risks

- If any of the 6 components' prop signatures change, `cfg.dtsPropsFor` must
  be updated by hand to match (nothing enforces this automatically since
  there's no real `.d.ts` to diff against).
- If a new UI component is added to `frontend/src/components/ui/`, it needs
  a new export line in `frontend/.design-sync-entry.mjs`, a
  `componentSrcMap` entry, and a `dtsPropsFor` entry to be picked up.
- `cssEntry` points at `src/styles/theme.css` for tokens; per-component CSS
  (`badge.css`, `button.css`, etc.) rides in automatically via each
  component's own CSS import, so it doesn't need separate wiring.

## Known render warns

- `[FONT_MISSING]` for "Inter" — accepted as a substitute (user OK,
  2026-07-13). The app itself never loads Inter as a web font (no
  `@font-face`, no Google Fonts link) — `--font-sans` already falls back to
  the system stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI',
  sans-serif`) in real production use, so previews rendering with the system
  fallback is faithful to shipped behavior, not a downgrade.
- Playfair Display (`--font-serif`, used for `h1`/`h2`/`h3`) IS loaded in
  production, via a Google Fonts `<link>` in `frontend/index.html` — that
  isn't visible to the converter's CSS scrape (it only sees stylesheets, not
  the HTML `<head>`). Fixed by fetching the real Google Fonts `@font-face`
  CSS (the actual woff2 URLs Google serves to a modern Chrome UA) into
  `frontend/.design-sync-fonts.css`, wired via `cfg.extraFonts`. Fonts load
  live from Google's CDN in previews, same as production — nothing was
  downloaded/vendored. If the Google Fonts URL in `index.html` ever changes
  (different weights/styles), re-fetch this file to match.
