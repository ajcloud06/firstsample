# BookSlot (ajcloud.manager) — Project Overview

> Generated 2026-07-12 as a snapshot of the codebase at its current state. This is not a git changelog (the repo has no commit history / is not yet a git repository) — it's a structural map, design-system reference, and page-by-page walkthrough based on what's actually implemented.

## 1. What this project is

**BookSlot** is a two-sided appointment-booking platform for barbershops/salons:

- **Barbers (shop owners)** get a dashboard to manage their business: services, staff, clients roster, appointments, and shop settings.
- **Clients (customers)** get a public-facing directory to browse shops, view a barber's profile, and book an appointment with a specific staff member and service at a specific time.

The product name in-app is **"BookSlot"** (see the dashboard sidebar logo and the landing page `<title>`), while the repo/package is named `ajcloud-manager` / `booking-platform-frontend`.

---

## 2. Tech stack

| Layer | Choice |
|---|---|
| Frontend framework | React 19 + Vite 6 |
| Routing | React Router v7 (lazy-loaded routes, code-splitting per page) |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) for layout utilities + hand-written, feature-scoped CSS files under `src/styles/` for visual design (gradients, glow, motion) |
| Animation | Framer Motion 11 (custom `FadeIn`/`SlideUp`/`ScrollReveal`/`AnimatedCounter` wrappers), plus `@react-three/fiber`/`three.js` as a dependency |
| Icons | lucide-react |
| HTTP client | axios (`axiosInstance.js` — scaffolded, currently unused) |
| Backend / data | **Supabase** (Postgres + Auth + Storage) — no custom backend server; the frontend talks to Supabase directly via `@supabase/supabase-js` |
| Auth | Supabase Auth, powering **two independent identity systems** (barber accounts and client accounts) |
| DB security | Postgres Row Level Security (RLS) — every table is tenant-scoped in the database itself |

No test runner, CI config, or backend server framework exists yet — this is a Supabase-backed single-page app.

---

## 3. Design system

Design tokens live in [`src/styles/theme.css`](frontend/src/styles/theme.css) as CSS custom properties, switched by a `data-theme` attribute (`ThemeContext` + `ThemeToggle`). The aesthetic reads as **dark, warm, "premium barbershop"** — closer to a boutique hospitality brand than a generic SaaS dashboard.

### Color palette

| Token | Dark (default) | Light |
|---|---|---|
| `--color-background` | `#0b0a08` (near-black, warm) | `#faf8f3` (warm off-white) |
| `--color-card` | `#17150f` | `#ffffff` |
| `--color-primary` (gold) | `#d4af37` | `#b8912f` |
| `--color-accent` (deep teal) | `#0f6b5c` | `#0b5b4e` |
| `--color-accent-secondary` (copper) | `#b87333` | `#9c5f2e` |
| `--color-text-primary` | `#f5f1e7` (warm ivory) | `#17150f` |
| `--color-text-muted` | `#a39c8f` | `#6b6459` |

The primary gradient (`linear-gradient(135deg, gold → darker gold)`) is used for headline highlights, primary buttons, and the dashboard logo mark. A radial `--gradient-glow` (soft gold bloom) powers the animated hero background and the CTA section's glow.

### Typography

- **Headings (`h1`/`h2`/`h3`)**: `'Playfair Display', Georgia, serif` — an editorial, high-end serif, used for every section title and page headline.
- **Body/UI**: `'Inter', -apple-system, ... sans-serif`.
- A `.subtitle-fancy` utility (italic serif) is used selectively for short client-facing taglines (hero subtext, client auth subtitles) to echo the headline typography in supporting copy.
- Fluid type scale from `--text-xs` (0.75rem) to `--text-7xl` (4.5rem), with the hero headline scaling from `text-5xl` on mobile up to `text-7xl` at 1280px+.

### Shape, motion & elevation

- Buttons and badges are fully pill-shaped (`--radius-full`); cards use `--radius-lg` (1.25rem).
- Standard easing is `cubic-bezier(0.16, 1, 0.3, 1)` ("smooth" ease-out) at 150/300/600ms durations — consistent across CSS transitions and Framer Motion variants.
- Interactive cards lift 6px and glow on hover (`.card-interactive:hover`); primary buttons lift 2px and intensify their glow shadow.
- All animation respects `prefers-reduced-motion` both at the CSS level (global override in `base.css`) and in JS (`usePrefersReducedMotion` hook, checked by the custom animation components).
- A small reusable animation component library backs the whole landing page: `FadeIn`, `SlideUp` (staggered via a `delay` prop), `ScrollReveal` (viewport-triggered), `AnimatedCounter` (counts up numeric stats), and `FloatingBackground` (ambient hero backdrop).

### Component primitives (`src/components/ui/`)

- **Button** — `btn-primary` (gradient + glow), `btn-secondary` (card-colored outline), `btn-ghost` (transparent); sizes `sm`/`md`/`lg`.
- **Card** — base surface (`.card`), with modifiers: `interactive` (hover lift/glow, used for feature/service/barber cards), `glass` (blurred translucent, for content floating over the hero), `selectable`/`card--selected` (booking-flow pickers — barber, service, date, time slot all reuse this).
- **Badge** — pill status labels: `neutral`, `primary` (gold), `success` (green), `warning` (amber — used for `PENDING`), `danger` (red — used for `CANCELLED`).
- **Calendar** — a self-built Sunday–Saturday month grid (no external date-picker library), supporting single-date and range selection, with a `isDateUnavailable` hook for graying out a shop's closed days.
- **ThemeToggle**, **Toast** (used for booking confirmations/errors on the client home page).

---

## 4. Repository structure

```
ajcloud.manager/
├── package.json                # root — thin wrapper, npm scripts proxy into frontend/
├── supabase/
│   └── schema.sql               # full DB schema + RLS policies (source of truth for the backend)
└── frontend/                    # the actual React app
    ├── vite.config.js           # path alias "@" -> src/, vendor/motion chunk splitting
    ├── tailwind.config.js
    ├── .env.example
    └── src/
        ├── main.jsx / App.jsx / App.css / index.css
        ├── components/
        │   ├── animations/   # FadeIn, SlideUp, ScrollReveal, AnimatedCounter, FloatingBackground
        │   ├── client-auth/  # ClientAuthPanel, PhoneAuthPanel
        │   ├── layout/       # Navbar, Footer, MobileMenu
        │   ├── routing/      # ProtectedRoute (barber), ClientProtectedRoute (client)
        │   ├── sections/     # Hero, Features, ServicesPreview, HowItWorks, Testimonials, CallToAction
        │   └── ui/           # Badge, Button, Calendar, Card, ThemeToggle, Toast
        ├── contexts/         # AuthContext, ClientAuthContext, ThemeContext
        ├── hooks/            # usePrefersReducedMotion, useScrollPosition
        ├── layouts/          # DashboardLayout
        ├── pages/
        │   ├── LandingPage.jsx
        │   ├── auth/              # LoginPage, RegisterPage (barber)
        │   ├── client-auth/       # ClientLoginPage, ClientRegisterPage, CompleteProfilePage
        │   ├── client/             # ClientHomePage, BarberDirectoryPage, BarberDetailPage
        │   └── dashboard/          # OverviewPage, AppointmentsPage, ServicesPage, StaffPage, ClientsPage, SettingsPage
        ├── services/
        │   ├── api/axiosInstance.js   # scaffolded, unused
        │   └── supabase/client.js     # Supabase client singleton
        ├── styles/           # theme.css, base.css + feature-scoped: sections/, dashboard/, client/, ui/, auth/
        └── utils/            # appointmentValidation, availability (slot engine), cn, geo
```

---

## 5. Data model (`supabase/schema.sql`)

Drop-and-recreate script, safe to re-run in the Supabase SQL editor. Core tables:

- **`barber_profiles`** — one row per shop owner (tenant root): business name, bio, category, address, avatar, published state, default `open_time`/`close_time`.
- **`services`** — a shop's offerings (name, duration, price, active flag).
- **`barbers`** — individual staff members, each with their own hours. A staff-less shop acts as its own sole "barber."
- **`closures`** — date ranges where a shop or specific staff member is unavailable.
- **`clients`** — a barber's own customer roster (walk-ins allowed, optionally linked to a real account via `user_id`).
- **`client_profiles`** — a customer's own account, independent of any barber. `phone` nullable until the mandatory post-signup step.
- **`appointments`** — client + service + optional staff member + time range + status (`PENDING` → `SCHEDULED`/`CANCELLED`).
- **`reviews`** — 1–5 star rating + comment, tied to a completed appointment.
- **`barber_public_ratings`** — aggregate view (avg rating, review count) powering directory sort, without exposing individual reviews publicly.

### Notable design decisions
- **Double-booking prevention at the DB level**: a Postgres `EXCLUDE USING gist` constraint on `appointments` makes overlapping `PENDING`/`SCHEDULED` bookings for the same staff member (or staff-less shop) impossible to insert, even under concurrent requests.
- **Past-dated bookings rejected by trigger**, scoped to `INSERT` only so existing appointments can still be cancelled after their time passes.
- **Two independent RLS-gated identities** — barbers and clients are both Supabase Auth users, but treated as entirely separate account types.
- **Column-level UPDATE hardening**: `authenticated` only has grant on `(status, start_time, end_time, notes)` on `appointments` — nobody can smuggle in a different `client_id`/`service_id` via update.
- **Clients can never self-confirm**: the client-facing update policy's `WITH CHECK` only allows landing on `PENDING` or `CANCELLED` — "only a barber can confirm" is DB-enforced, not just UI convention.
- **Public read policies** expose shop listings, active services/staff, and closures to anonymous visitors — browsing needs no login; auth is only enforced at the moment of confirming a booking.
- **Storage bucket `barber-photos`** — public-read, writes scoped by folder-prefix (`<barber_profile_id>/...`), same tenant pattern as table RLS.

---

## 6. Page-by-page walkthrough

### 6.1 Landing Page — `/`  (`LandingPage.jsx`)

The public marketing site. A thin composition of self-contained sections, each with its own CSS file:

**Navbar** (sticky, `z-navbar`) — transparent on load, transitions to a blurred glass background (`backdrop-filter`) once scrolled past 20px (`useScrollPosition` hook). Left: "B" logo mark in a gold-gradient square + "BookSlot" wordmark. Center: inline nav links (`Home / Services / How it Works / Pricing / About / Contact`) hidden below 1024px. Right: theme toggle, a pill "Book Now" primary button (desktop only), and a 3-line hamburger that morphs into an X and opens **MobileMenu** — a full-screen overlay that slides in from the right (Framer Motion, `x: '100%' → 0`), staggering each nav link in with a 60ms delay and ending in a large "Book Now" CTA.

**Hero** — the first full-bleed section. `FloatingBackground` renders an ambient animated backdrop behind everything. Content is centered, max 720px wide:
- A pill "badge" ("Now live for barbershops") with a pulsing gold dot, fading in first.
- A massive serif headline ("Book Your Next Appointment **in Seconds**") that scales from `text-5xl` → `text-7xl` across breakpoints, with "in Seconds" rendered in the gold gradient via `background-clip: text`.
- An italic serif subtext line.
- Two pill CTAs: gradient-gold "Book Now →" (links to `/client/barbers`) and a card-outlined "▷ See How It Works" (anchors to `#how-it-works`).
- A trust row: three overlapping circular initials avatars ("JD" "MK" "AS" "+"), a 5-star row, and "Rated 4.9/5 by 3,200+ customers."
- Below the fold, a 3-column stat strip with `AnimatedCounter`s that count up to 12,000+ appointments, 850+ shops, 98% satisfaction — each staggering in with an increasing delay.
- Every element above enters via `FadeIn`/`SlideUp` with cascading delays (0.1s → 0.5s+), so the whole hero assembles top-to-bottom on load.

**Features** — "Why BookSlot" eyebrow + serif H2 ("Everything you need, nothing you don't"). A responsive grid of 6 interactive cards (Easy Booking, Real-Time Availability, Secure Platform, Instant Confirmation, Business Management, Customer Reminders), each with a lucide icon in a circular badge, title, and description. Cards `ScrollReveal` in with an 0.08s stagger and lift/glow on hover.

**ServicesPreview** — "Browse by Category" eyebrow. A grid of 6 small interactive icon cards (Barbershop, Beauty Salon, Hair Styling, Beard Care, Spa, Facial) — a lightweight category taster, not a real filter (categories aren't wired to the directory's filtering yet).

**HowItWorks** — "How It Works" eyebrow, 3-step numbered flow (Find → Book → Enjoy), each step a large icon "number" mark plus title/description, revealing with a heavier 0.15s stagger for a more deliberate pace.

**Testimonials** — "Loved by clients and shops alike." 3 static (non-hover-lift) quote cards, each with a large quote-mark icon, a 5-star row, italicized quote text, and an author row (circular initials avatar + name + role). Deliberately non-interactive so the quotes read comfortably.

**CallToAction** — final conversion section, reusing the hero's gold radial glow (`cta__glow`) to visually bookend the page. Large serif headline, subtitle, and two CTAs: "Book Now" (client) and "List Your Shop" (barber signup) — the only place on the landing page that explicitly targets both audiences side-by-side.

**Footer** — 3-column link layout (Explore / For Clients / For Business) plus a brand column with the logo, tagline, and a `mailto:` contact link. Bottom bar: copyright with a dynamically computed year.

---

### 6.2 Barber Login — `/login`  (`LoginPage.jsx`)

Centered single `auth-card` on the plain themed background (`.auth-page`). Serif "Welcome back" title, muted subtitle. A minimal email + password form (labeled inputs, `.form-input` styling shared across the whole app), a full-width primary pill submit button with a "Logging in…" busy state, and an inline red `.auth-form__error` banner on failure. Footer links: "Sign up" (→ `/register`) and "Looking to book an appointment? Client Login" (→ `/client/login`) — cross-links between the two identity systems.

### 6.3 Barber Register — `/register`  (`RegisterPage.jsx`)

Same `auth-card` shell. "List your business" title. Fields: name, business name, email, password (min 8 chars). On submit, creates both the Supabase Auth user and the `barber_profiles` row in one flow; if Supabase requires email confirmation, shows "Check your email…" instead of erroring. Successful signup routes straight into `/dashboard`.

### 6.4 Barber Dashboard — `/dashboard/*`  (gated by `ProtectedRoute`)

**Shell (`DashboardLayout.jsx`)** — a CSS grid: fixed 240px left sidebar + fluid main area (sidebar collapses below 900px — no mobile drawer yet, just hidden). Sidebar: gold-gradient "B" logo mark, then 6 nav links with lucide icons (Overview / Appointments / Services / Staff / Clients / Settings), the active link highlighted with a translucent gold background + gold text. The Appointments link carries a small red dot badge when `pendingCount > 0`, sourced from `AuthContext` and refreshed both on a 60s poll and immediately after any status-changing mutation. Topbar: business name on the left, theme toggle + outlined "Log out" button on the right. Content area caps at 1100px width.

**Overview** (`/dashboard`) — a 4-tile `stat-grid` (Total Clients, Appointments This Month, Avg. Satisfaction as `X.X★`, Today's Appointments count), computed client-side from 4 parallel Supabase queries. Below, a "Today's Schedule" panel: either an empty-state message or a table (Time / Client / Phone / Service / Staff / Status) with color-coded `Badge`s (amber PENDING, gold SCHEDULED, red CANCELLED).

**Appointments** (`/dashboard/appointments`) — full CRUD list plus a manual "create appointment" form for phone/walk-in bookings (client name, phone, service, staff picker, start time). New bookings find-or-create the client roster row by phone within that shop, then insert the appointment. Status badges match the Overview page's color scheme.

**Services** (`/dashboard/services`) — an "Add a Service" inline form (name, description, duration in minutes, price) above a list of existing services, each editable in place (name/description/duration/price) and toggleable active/inactive.

**Staff** (`/dashboard/staff`) — add/edit staff members: name, role, per-person open/close time, and an optional photo upload (JPEG/PNG/WebP, capped at 5MB, uploaded to the `barber-photos` storage bucket). Staff without a photo show a circular fallback avatar with their initials, matching the same avatar pattern used on the client-facing directory.

**Clients** (`/dashboard/clients`) — the barber's manual customer roster: an "Add a Client" inline form (name, email, phone, notes) above a deletable list — for logging walk-ins that don't have their own client account.

**Settings** (`/dashboard/settings`) — shop-wide open/close time editor, plus a closures manager: pick a staff member (or leave blank for whole-shop), a date range via the shared `Calendar` component (click-to-set-start, click-to-extend-end interaction), an optional reason, and a list of existing upcoming closures.

### 6.5 Client Login — `/client/login`  (`ClientLoginPage.jsx`)

Same `auth-card` shell as the barber login, but content is delegated to the shared **`ClientAuthPanel`** component (reused inside the booking flow too). Title "Welcome back," italic-serif subtitle "Log in to book your next appointment." A pill toggle switches between **Email** and **Phone** sign-in methods:
- *Email*: email/password form, plus a "Continue with Google" secondary button (Supabase OAuth redirect), plus a login/register mode toggle inline.
- *Phone*: `PhoneAuthPanel` — a two-step flow (collect name+phone → a visible "OTP verification is coming soon" stub screen with a "Continue" button that proceeds anyway via Supabase anonymous auth under the hood). Built with a clean seam to drop in real OTP later.

After auth, redirects to `/client/home` (or wherever the user was trying to reach) if their profile has a phone on file, otherwise to the mandatory phone-completion step.

### 6.6 Client Register — `/client/register`  (`ClientRegisterPage.jsx`)

Same shell/panel as Client Login, opened in register mode by default — collects name, phone (with a country-code select, Morocco `+212` default plus France/Spain/UK/US), email, password.

### 6.7 Complete Profile — `/client/complete-profile`  (`CompleteProfilePage.jsx`, gated by `ClientProtectedRoute requirePhone={false}`)

A single-field interstitial ("One more thing" / "We need your number to confirm bookings.") — phone input, submit, then continues to wherever the client originally intended to go (preserved via router `location.state.from`).

### 6.8 Barber Directory — `/client/barbers`  (public, `BarberDirectoryPage.jsx`)

"Find a Barber" header with a tagline ("Pick a shop. Check times. Book."). A "Find shops near me" secondary button triggers browser geolocation + a geocoding pass over each shop's address, then re-sorts the grid by distance ("~2.3 km away"); without it, shops default-sort by rating then review count then name. Each shop renders as an interactive `Card` (circular avatar or initials fallback, business name, category badge, bio excerpt, rating "★ 4.8 (32)") linking into its detail page.

### 6.9 Barber Detail / Booking flow — `/client/barbers/:id`  (public until confirming, `BarberDetailPage.jsx` — the largest page in the app, ~700 lines)

The core booking UX, built from the same `PickerCard` (a `Card` in `selectable` mode) pattern at every step:
1. **Pick staff/service** — selectable cards per staff member (photo/initials, name, role) and per active service (name, duration, price); a "Book Now" affordance is available even without explicitly choosing a preferred staff member (falls back to "any available"/shop-level).
2. **Pick a date** — the shared `Calendar` component, with closed days (per shop or per staff) grayed out via `isDateClosedForCandidates`, and a "find nearest available" shortcut (`findNearestAvailable`) that jumps to the next open slot instead of making the client hunt manually.
3. **Pick a time slot** — free slots computed client-side by `utils/availability.js` from the barber's/staff's hours, existing appointments, and closures, rendered as a row of selectable time chips.
4. **Confirm** — if the client isn't authenticated, `ClientAuthPanel` is shown inline (no page navigation); the in-progress booking selection is persisted to `sessionStorage` (`pendingBooking:<barberId>`) so it survives a full page reload from Google's OAuth redirect and auto-resumes once auth completes. If authenticated but missing a phone, the same complete-profile requirement applies inline.

A back arrow returns to the directory. The whole flow visually stays within the same warm dark theme, gold-accented selection states (`card--selected` gets a gold border + glow), and reuses `dashboard-shared.css`/`auth.css` for form and table styling rather than introducing new visual language.

### 6.10 Client Home — `/client/home`  (gated by `ClientProtectedRoute`, `ClientHomePage.jsx`)

The client's own dashboard: a list of their appointments (newest first) with shop name, service, staff, time, and a status `Badge`. Each upcoming appointment can be **cancelled** or **rescheduled** — rescheduling reuses the same `Calendar` + slot-picking UI as the original booking flow, inline per-row, and always lands the appointment back on `PENDING` (per the DB policy — a barber must re-confirm). A one-time `Toast` notification surfaces booking-flow confirmations (e.g. "Appointment requested!") right after landing here from `BarberDetailPage`, then clears itself from history state so back/forward navigation doesn't replay it. Quick links (Home / Search shops / Log out) sit at the top.

---

## 7. Feature layers (build progression, inferred from the code)

Based on the code's structure and in-line comments, the project appears to have been built in roughly this order:

1. **Scaffolding** — Vite + React 19 + Tailwind v4 bootstrap, path alias `@` → `src/`, vendor/motion chunk splitting.
2. **Marketing landing page** — Navbar, Hero, Features, ServicesPreview, HowItWorks, Testimonials, CallToAction, Footer, plus the animation component library and theme system.
3. **Barber accounts + dashboard shell** — `AuthContext`, `ProtectedRoute`, `DashboardLayout`, and the six dashboard pages.
4. **Database schema and RLS** — full multi-tenant Postgres schema, exclusion-constraint double-booking prevention, ownership-scoped RLS.
5. **Staff (multi-barber-per-shop) support** — `barbers` table, per-staff hours, `closures`, appointment staff assignment — layered on the original single-barber model.
6. **Client-facing identity and booking flow** — `ClientAuthContext`, `ClientProtectedRoute`, `client_profiles`, directory browsing, the full booking flow in `BarberDetailPage`, mandatory phone step, client home page.
7. **Reviews / ratings** — `reviews` table + `barber_public_ratings` view for directory sort without leaking individual reviews.
8. **Hardening pass** — column-level UPDATE grants, tightened `WITH CHECK` clauses preventing client self-confirmation, idempotent storage policies.

---

## 8. Environment configuration

```
VITE_SUPABASE_URL=            # Supabase project URL
VITE_SUPABASE_ANON_KEY=       # Supabase anon/publishable key (safe to expose — RLS is the real gate)
VITE_API_BASE_URL=            # placeholder for a future non-Supabase backend (unused today)
VITE_SITE_URL=                # canonical URL for meta tags
VITE_ANALYTICS_ID=            # placeholder for future analytics (Plausible/PostHog)
```

The Supabase **secret/service-role key must never** go into a `VITE_`-prefixed variable, since anything with that prefix ships to the browser bundle.

---

## 9. Running the project

```bash
npm run dev     # from repo root — proxies to `npm run dev --prefix frontend` (Vite dev server, port 5173)
npm run build   # proxies to `npm run build --prefix frontend`
```

Database setup: run `supabase/schema.sql` once in the Supabase Dashboard's SQL Editor — safe to re-run any time (no production data depends on it yet).

---

## 10. What's explicitly not built yet (per in-code notes)

- Real OTP verification for phone login (currently stubbed via Supabase anonymous auth).
- Any backend beyond Supabase (`axiosInstance.js` is scaffolded but unused).
- Composite foreign-key tenant guarantees on `appointments`/`reviews` (relies on RLS alone — a deliberate, documented tradeoff for schema simplicity at current scale).
- Analytics integration (`VITE_ANALYTICS_ID` is a placeholder).
- Service-category filtering on the directory (the landing page's `ServicesPreview` categories aren't wired to actual directory filters).
