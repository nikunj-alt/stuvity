# StuVity — Study With Velocity

An AI-powered study studio built for Indian students in **Classes 8–12**, bringing together a personal AI tutor, conflict-free weekly study planner, digital resource library, and mindful break zone in one Next.js + Supabase application.

**Live URL:** https://stuvity.vercel.app

---

## Key Features

- **Home Studio (`/home`):** Daily progress snapshot, active study streak, today's timetable, daily inspirational quote, recent resources, and `⌘K` quick-jump command palette.
- **Gyani Baba (`/gyani-baba`):** AI study partner powered by the Google Gemini API (`/api/gyani`) with 5 learning modes (`Easy Explanation`, `Detailed Learning`, `Exam Preparation`, `Quick Revision`, `Practice`), English/Hindi support, class/stream context, and per-user rate limiting.
- **Punctual Pandit (`/punctual-pandit`):** Conflict-free 7-day study planner with manual session creation, overlap detection, auto-generated weekly schedules, and completion tracking.
- **Padhaku Corner (`/padhaku-corner` & `/padhaku-corner/downloads`):** Filterable digital library of notes, chapter summaries, worksheets, and sample papers backed by Supabase Storage (`stuvity-books`).
- **Chillama (`/chillama`):** Dedicated break lounge with external movie and anime destinations.
- **Pricing (`/pricing`):** Free and Pro plan comparison with subscription history (`/api/subscription`).
- **Auth & Guest Demo (`/login`, `/register`, `/forgot-password`, `/onboarding`, `/auth/callback`):** Email/password auth, Google OAuth via server-side PKCE callback (`/auth/callback`), and a zero-signup Guest Demo mode.
- **Admin Console (`/admin`):** Role-guarded dashboard (`/api/admin`, `/api/admin/stats`) for managing resources, daily quotes, announcements, and support tickets.

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, Turbopack, Cache Components) & React `19.3.0`
- **Language & Styling:** TypeScript `5`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
- **Typography & Themes:** `Bricolage Grotesque`, `Inter`, `Cormorant Garamond`, and `JetBrains Mono` with 3 studio themes (`Sage Oat`, `Forest Night`, `Warm Linen`) and custom per-route backdrops in `public/backdrops/`
- **Backend & Auth:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`) in the `stuvity` Postgres schema with Row Level Security
- **AI:** Google Gemini REST API (`GEMINI_API_KEY`, `GEMINI_MODEL`)
- **Hosting:** Vercel (`stuvity.vercel.app`)

---

## Project Structure

```text
src/
├── app/
│   ├── (auth)/          # /login, /register, /forgot-password, /onboarding
│   ├── (app)/           # /home, /gyani-baba, /punctual-pandit, /padhaku-corner,
│   │                    # /chillama, /pricing, /profile, /settings, /support, /admin, ...
│   ├── auth/callback/   # Server-side PKCE OAuth / email redirect callback
│   └── api/             # /api/gyani, /api/resource-download, /api/subscription, /api/admin
├── components/          # AppShell, Footer, PageBackdrop, ThemeProvider, ThemeSwitcher, UI primitives
├── lib/
│   ├── gemini/          # Gemini config & usage/rate-limit helpers
│   ├── supabase/        # Browser & server SSR clients + generated DB types
│   └── constants.ts
└── middleware.ts        # Canonical production host redirect
supabase/
└── migrations/
    └── 20261202000000_stuvity_schema.sql
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Leave `GEMINI_API_KEY` empty to run in demo mode without AI responses (`503` unconfigured state handled gracefully in UI).

### 3. Set up Supabase

1. Apply `supabase/migrations/20261202000000_stuvity_schema.sql` to your Supabase project (creates the `stuvity` schema, tables, triggers, RLS policies, and `stuvity-books` bucket).
2. In **Supabase Dashboard → Authentication → URL Configuration**, set:
   - **Site URL:** `https://stuvity.vercel.app` (or `http://localhost:3000` for local-only dev)
   - **Redirect URLs:** `https://stuvity.vercel.app/**` and `http://localhost:3000/**`
3. Enable the **Google** provider under **Authentication → Providers** if using Google OAuth.

### 4. Grant Admin Access

To promote an existing user to admin, run in the Supabase SQL Editor:

```sql
update stuvity.profiles
set role = 'admin'
where email = 'your-email@example.com';
```

---

## Scripts

```bash
npm run dev     # Start local development server at http://localhost:3000
npm run build   # Build production bundle
npm run start   # Start production server
npm run lint    # Run ESLint
```

---

## Deployment

Deploy to Vercel with the environment variables from `.env.example` configured for Production and Preview. Connect the GitHub repository under **Vercel Project Settings → Git** to enable automatic deployments on push to `main`.
