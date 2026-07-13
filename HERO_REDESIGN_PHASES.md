# Hero Redesign — Phase Tracker

> Tracks progress on the editorial oversized-typography Hero redesign across sessions.
> Reference this file at the start of a new session to see what's done and what's next.
> Full design decisions live in the approved plan; this file is the checklist.

## Decisions locked
- **Word:** ÉLÉGANCE (French, Playfair Display 800, gold-gradient text-clip)
- **Photo:** scissors close-up on black background — Unsplash, [Li Zhang (@sunx)](https://unsplash.com/photos/a-close-up-of-a-pair-of-scissors-on-a-black-background-5qcTsCrxh5Y), Unsplash License (free commercial use, no attribution required)
- **Layout:** `.hero__stage` — word in flow, photo absolutely positioned overlapping it, supporting column (tagline/subtitle/CTAs/trust) bottom-right, badge above the stage. Single breakpoint at 1024px (overlap → stacked).
- **Scope:** Hero section copy only translated to French. Full-app French localization is a separate future initiative (needs an i18n library, spans dashboard/auth/booking flow) — not part of this work.

## Phase 1: Layout & Composition Decisions + Asset Sourcing — ✅ Complete
- Word, photo source, layout composition, and French copy all decided and approved.

## Phase 2: Markup / Structure — ⬜ Not started
- [ ] Download hero-scissors.jpg into `frontend/src/assets/images/`
- [ ] Restructure `Hero.jsx` into stage/word/photo/supporting-column shape
- [ ] Swap in French copy (badge, tagline, subtitle, CTAs, trust text, stat labels, aria-label)
- [ ] Add inline SVG duotone filter defs
- [ ] Add `.sr-only` span to the `<h1>` for accessible name

## Phase 3: Styling / Responsive Behavior — ⬜ Not started
- [ ] `hero.css` rewrite: stage positioning, word clamp typography, photo mask/filter/rotation, supporting column, badge/CTA/trust updates
- [ ] `theme.css`: `--hero-photo-filter` / `--hero-photo-blend` tokens (dark + light)
- [ ] `base.css`: `.sr-only` utility
- [ ] 1024px breakpoint (overlap ↔ stacked)
- [ ] Verify no horizontal overflow at 320px–2560px

## Phase 4: Animation Integration — ⬜ Not started
- [ ] Wire `FadeIn`/`SlideUp` onto the new structure with adjusted stagger delays
- [ ] Confirm `prefers-reduced-motion` fallback still works

## Phase 5: Final Review & Testing — ⬜ Not started
- [ ] Visual check at mobile/tablet/desktop
- [ ] Visual check in both dark and light theme (photo duotone especially)
- [ ] Confirm nav anchors, `/client/barbers` link, counters, badge all still work
- [ ] Check text contrast where supporting column sits near/over the photo
