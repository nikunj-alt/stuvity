<div align="center">
  <img src="./public/icons/icon-192.png" alt="StuVity Emblem" width="92" height="92" />
  <h1>StuVity — Study With Velocity</h1>
  <p>
    <em>An unhurried, deeply focused AI-powered study studio crafted for Indian students in Classes 8–12.</em>
  </p>

  <p>
    <a href="https://stuvity.vercel.app">
      <img src="https://img.shields.io/badge/Live%20Studio-stuvity.vercel.app-176B52?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Studio" />
    </a>
    <a href="https://github.com/nikunj-alt/stuvity/releases/latest">
      <img src="https://img.shields.io/badge/Release-v1.1.0%20APK%20%26%20EXE-C99730?style=for-the-badge&logo=github&logoColor=white" alt="Releases" />
    </a>
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-344C3D?style=for-the-badge" alt="MIT License" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/Platforms-Web%20%C2%B7%20Android%20%C2%B7%20Windows-101D17?style=flat-square" alt="Platforms" />
  </p>

  <p>
    <a href="https://stuvity.vercel.app"><strong>Launch Web Studio →</strong></a>
    &nbsp;&nbsp;·&nbsp;&nbsp;
    <a href="https://github.com/nikunj-alt/stuvity/releases/latest"><strong>Download Android APK & Windows EXE →</strong></a>
    &nbsp;&nbsp;·&nbsp;&nbsp;
    <a href="https://t.me/stuvityofficial"><strong>Telegram Community →</strong></a>
  </p>
</div>

<p align="center">
  <img src="./public/backdrops/home.jpg" alt="StuVity Twilight Study Studio" width="100%" />
</p>

---

## Philosophy

Most student tools feel loud, cluttered, and built like spreadsheets. **StuVity** takes an organic editorial approach — pairing warm paper textures, botanical forest palettes, calm typography, and distraction-free study workflows across web, mobile, and desktop.

---

## Available Everywhere

| Platform | Package | Link |
| :--- | :--- | :--- |
| **Web Studio** | Progressive Web App (Desktop & Phone) | **[stuvity.vercel.app](https://stuvity.vercel.app)** |
| **Android** | Signed TWA App (`app.vercel.stuvity.twa`) | **[StuVity-Android.apk](https://github.com/nikunj-alt/stuvity/releases/latest)** |
| **Windows (Portable)** | Standalone executable (zero install) | **[StuVity-Portable.exe](https://github.com/nikunj-alt/stuvity/releases/latest)** |
| **Windows (Installer)** | Desktop & Start Menu one-click setup | **[StuVity-Setup.exe](https://github.com/nikunj-alt/stuvity/releases/latest)** |

---

## Studio Modules

| Module | Route | Highlights |
| :--- | :--- | :--- |
| **Home Studio** | `/home` | Daily study snapshot, streak & focus counters, today's blocks, curated quote, and `⌘K` quick-jump palette |
| **Gyani Baba** | `/gyani-baba` | Adaptive AI study mentor with 5 learning modes (`Easy Explanation`, `Detailed Learning`, `Exam Preparation`, `Quick Revision`, `Practice`) and English/Hindi support |
| **Punctual Pandit** | `/punctual-pandit` | Conflict-free 7-day study timetable with overlap detection, smart schedule generation, and block completion tracking |
| **Padhaku Corner** | `/padhaku-corner` | Animated launch portal directing straight to our [`@stuvitybooks`](https://t.me/stuvitybooks) Telegram channel for NCERT notes, worksheets, and sample papers |
| **Chillama** | `/chillama` | Dedicated break lounge for mindful downtime between intense study sessions |
| **Admin Console** | `/admin` | Role-protected console for publishing library resources, daily quotes, announcements, and resolving student support tickets |

---

## Craft & Visual System

- **Three Curated Palettes:** `Sage Oat` (light botanical paper), `Forest Night` (low-glare midnight emerald), and `Warm Linen` (classic sunlit cream).
- **Editorial Typography:** `Bricolage Grotesque` for crisp headings, `Inter` for clean UI legibility, `Cormorant Garamond` for italic display accents, and `JetBrains Mono` for timers and stats.
- **Responsive Phone & Laptop Modes:** Automatic device detection pairs a floating pill header on laptops with a thumb-friendly frosted bottom dock and collapsible tutor settings on phones.
- **Signature Motion:** Botanical startup reveal curtain, orbital brand loader, top navigation streak bar, and calm surface entrances.

---

## Architecture Overview

```text
stuvity/
├── src/
│   ├── app/             # Next.js App Router pages, PWA manifest, OAuth callback, & API routes
│   ├── components/      # AppShell, Footer, PageBackdrop, StartupSplash, ThemeProvider, & UI kit
│   └── lib/             # Supabase SSR clients, Gemini tutor helpers, constants, & device hook
├── public/
│   ├── backdrops/       # Custom per-route atmospheric studio artwork
│   ├── icons/           # PWA & adaptive launcher icons
│   └── .well-known/     # Digital Asset Links for fullscreen Android TWA verification
├── mobile/              # Android Trusted Web Activity (Gradle + AndroidBrowserHelper)
├── desktop/             # Windows Electron desktop wrapper & offline fallback view
└── supabase/            # Postgres schema, RLS policies, & storage configuration
```

---

## Technology Stack

- **Core Web:** Next.js 16 (App Router, Turbopack, Cache Components), React 19, TypeScript 5, Tailwind CSS 4
- **Data, Auth & Storage:** Supabase Auth (Email + Google PKCE OAuth), PostgreSQL with Row Level Security, Supabase Storage
- **AI Engine:** Google Gemini REST API with per-user rate limiting and mode-aware prompting
- **Native Wrappers:** Android Trusted Web Activity (Gradle) & Windows Desktop (Electron + electron-builder)
- **Cloud Delivery:** Vercel Production Hosting & GitHub Actions automated native builds

---

## License

Released under the **[MIT License](./LICENSE)** © 2026 Nikunj Kumar.
