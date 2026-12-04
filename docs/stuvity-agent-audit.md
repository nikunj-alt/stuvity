# StuVity — 13-Specialist Agent Audit

**Product:** StuVity — Next.js study studio (web + TWA + Electron) for Indian students, grades 8–12.
**Report date:** 2026-12-04
**Location:** `C:\Users\nikun\Desktop\stuvity`
**Scope:** 13 specialist agents (AI engineer, prompt engineer, LLM architect, mobile dev, Electron pro, UI designer, design bridge, accessibility tester, UI/UX tester, QA expert, test automator, security auditor, compliance auditor).
**Findings:** 33 CONFIRMED critical/high findings + 40 UNVERIFIED medium/low findings.

---

## 1. Executive Overview

StuVity is a well-architected, strongly design-led Next.js application with a coherent editorial/botanical visual system, a real multi-surface distribution story (web, Android TWA, Electron shell), and a reasonable Supabase + Gemini backend. The audit found **no critical vulnerabilities in the desktop renderer posture** (sandboxed, no IPC bridge) and **a strong, genuinely implemented design language**. However, the audit exposed **deep, systemic problems in the AI cost/abuse control plane, the payment/subscription model, test infrastructure, and compliance for children's data** that collectively make the current production state unsafe to monetize or scale.

The single most important finding: **the "pro" paywall and the entire Gemini usage-accounting system are trust-the-client fiction.** Any signed-in user can self-grant a lifetime Pro subscription with no payment verification; the `ai_usage` table records message counts and character counts as if they were token counts; guest (unauthenticated) traffic bypasses rate limiting entirely; the rate limiter is non-atomic and fails open; and there is no daily/monthly cap, no plan-based quota, and no upstream timeout/retry/fallback on the single Gemini fetch.

The second systemic theme: **there is no test infrastructure whatsoever** — no test runner, no test files, no CI test job — while the codebase contains security-critical branching logic (admin auth, rate limiter, open-redirect guards, timetable conflict detection, subscription gating).

The third theme: **compliance gaps for a minor-facing product** (India DPDP Act) — no verifiable parental consent, no DPO/grievance officer, no children's-data privacy section, minors' raw chat content sent verbatim to Gemini, and a privacy policy that misrepresents "anonymized counts."

The mobile TWA has one quick, high-impact correctness fix (a malformed intent category that silently breaks deep-link/asset-link verification), and the PWA lacks the service-worker half entirely (no offline capability).

**Bottom line:** the design/UX layer is near-shipping quality; the data-plane security, monetization, test, and compliance layers are not ready for production.

---

## 2. Per-Domain Findings

Severity legend: **CRITICAL** / **HIGH** / MEDIUM / LOW. Status: **CONFIRMED** (verified against source) vs **UNVERIFIED** (reported by specialist, not independently re-verified in this synthesis).

### 2.1 AI Gateway — Gyani Baba route (`src/app/api/gyani/route.ts`, `src/lib/gemini/*`)

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 1 | HIGH | CONFIRMED | **Usage accounting stores proxies, not tokens.** `appendUsage(userId, body.messages.length, text.length, …)` writes the *message count* into `tokens_in` and the *character length* into `tokens_out` (ai_usage schema defines real number columns). Gemini returns true counts in `data.usageMetadata.promptTokenCount/candidatesTokenCount`, which are never read. Downstream analytics/cost attribution/per-token quota are systematically wrong. |
| 2 | HIGH | CONFIRMED | **Guest requests bypass rate limiting entirely and are never recorded.** The limit check runs only inside `if (userId && supabase)`; guests (`isGuestRequest`, client-supplied `guestId`) are exempt, and `appendUsage` is also guarded by `if (userId)`. An unauthenticated actor can issue unlimited paid Gemini calls — no quota, no accounting, no abuse signal. `guestId` is a self-asserted string with no server binding. |
| 3 | HIGH | CONFIRMED | **Rate limiter is check-then-act and non-atomic.** `getRateLimitInfo` counts rows, then the expensive call runs, then `appendUsage` inserts — nothing reserves a slot. N concurrent requests can all pass `count < 30` before any insert lands, exceeding RATE_LIMIT_MAX=30. Failures never record usage, so retry storms (e.g. persistent 502s) never count toward the cap. |
| 4 | HIGH | CONFIRMED | **Rate limiter fails open.** `getRateLimitInfo` returns `{count:0, resetAt:now}` on any DB error / missing supabase, and the gate `count >= RATE_LIMIT_MAX` therefore allows traffic during a DB outage. |
| 5 | HIGH | CONFIRMED | **No streaming.** Non-streaming `:generateContent`; the route awaits the full JSON and returns one `{text}` blob. Client (gyani-baba/page.tsx) waits for the entire generation (5–20s spinner) before rendering. No ReadableStream/SSE/abort. |
| 6 | HIGH | CONFIRMED | **No fallback, retry, or upstream timeout.** Exactly one `fetch()` with no `AbortController`, no retry, no `maxRetries`, no fallback model/provider. Any upstream failure → hard 502; a hung upstream holds the serverless function until platform default. |
| 7 | HIGH | CONFIRMED | **No hard daily/monthly caps and no plan-based quota tiers.** Only a uniform 30/hour rolling cap. `subscription/route.ts` models free vs pro (₹49/₹599), but the gyani route never reads the plan. No `maxOutputTokens` set on the Gemini request (output unbounded; only input capped at MAX_REQUEST_CHARS=6000). |
| 8 | HIGH | CONFIRMED | **User-influenced values interpolated unvalidated into the system prompt.** `subject`, `classLevel`, `stream`, `language`, `mode` are spliced straight from the body into `system_instruction` (line 69) with no whitelist, length cap, or escaping — a prompt-injection vector. Unknown slugs pass through silently (no server-side validation against constants). |
| 9 | HIGH | CONFIRMED | **The 5 learning modes are cosmetic labels.** `LEARNING_MODES` defines 5 modes, but the system prompt only interpolates the raw slug (`Mode: ${mode || "easy"}`) with no pedagogy instructions, while the Pro plan advertises "All 5 learning modes" as a paid feature. Indistinguishable behavior across modes. |
| 10 | MEDIUM | UNVERIFIED | **Upstream Gemini error bodies discarded.** On `!ok` the route returns generic `AI service error (status)` without reading the body; 429 QUOTA_EXCEEDED / 400 API_KEY_INVALID / SAFETY_BLOCKED are masked as a uniform 502, hurting diagnosis and UX. |
| 11 | MEDIUM | UNVERIFIED | **appendUsage awaited before responding** adds a serial Supabase insert round-trip (50–200ms) to user-visible latency. |
| 12 | MEDIUM | UNVERIFIED | **getRateLimitInfo selects unbounded rows** for counting (no `.limit()`/`.count()` aggregate). |
| 13 | MEDIUM | UNVERIFIED | **Bilingual instruction ambiguous** — no script directive (Devanagari vs Hinglish), English greeting hardcoded in frontend regardless of selected language, no mechanism to preserve language across turns. |
| 14 | MEDIUM | UNVERIFIED | **Minimal safety framing for minors** — only "never ask for personal details" / "don't claim to be human"; no `safetySettings` passed to Gemini. |
| 15 | LOW | UNVERIFIED | **No generationConfig** (temperature/maxOutputTokens/topP) set anywhere. |
| 16 | LOW | UNVERIFIED | **System prompt duplicates context** already present in `contents` history; regenerated identically per call. |
| 17 | LOW | UNVERIFIED | **No response caching / dedupe** for repeated typical-curriculum questions. |
| 18 | LOW | UNVERIFIED | **Rate-limit wait message overstates wait** — `resetAt` computed as now+full window rather than oldest-row expiry (sliding window). |
| 19 | LOW | UNVERIFIED | **Default model `gemini-4-hydrogen` looks like a placeholder** and will fail (404/400 → 502) if `GEMINI_MODEL` is unset in env. |

### 2.2 Subscription / Monetization (`src/app/api/subscription/route.ts`)

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 20 | HIGH | CONFIRMED | **Pro subscription can be self-granted with no payment verification.** POST accepts `{action, plan, period}` from any authenticated user, sets `active: action !== "cancel"`, and sets `expires_at` to +100 years when computed amount is 0. No payment provider (no Razorpay/Stripe), no order/webhook verification, no idempotency. PLANS_PRICES never reconciled with real charges. The paywall is trust-the-client. |
| 21 | MEDIUM | UNVERIFIED | **Any authenticated user can self-grant Pro** (acknowledged demo-only design gap in terms page; must not become the payment assert mechanism). |

### 2.3 Security & Abuse Control

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 22 | HIGH | CONFIRMED | **Gemini endpoint allows unauthenticated guest calls with no rate limiting** (guestId = client-supplied sessionStorage UUID, trivially forgeable/resettable; comment claims backend "can rate-limit" but does not; no IP-based limiting; no vercel.json platform limits). |
| 23 | HIGH | CONFIRMED | **Private storage bucket readable by every authenticated user.** Policy `stuvity_books_select` grants SELECT on ALL objects in the private `stuvity-books` bucket to any authenticated user; the `published=true` gate exists only in the server-side resource-download route. A student can enumerate bucket objects (including unpublished files) and create signed URLs, bypassing the publication gate. |
| 24 | MEDIUM | UNVERIFIED | **support_requests INSERT allows unauthenticated submissions and arbitrary user_id spoofing** (`for insert to public with check (true)`); an unauthenticated channel for spam and for targeting admins with embedded content. |
| 25 | MEDIUM | UNVERIFIED | **No admin audit trail** — destructive admin mutations are not audited; resource delete is non-transactional (storage removal best-effort; orphan blobs possible). Modifier actions trust body types without validation. |
| 26 | LOW | UNVERIFIED | **Resource download count publicly inflatable** — any authenticated user can increment `downloads_count` with no dedupe/rate-limit/ownership check. |
| 27 | LOW | UNVERIFIED | **Broad DEFAULT/grant privileges to `anon`** weaken defense-in-depth; a future table without RLS would be anonymously writable. |
| 28 | LOW | UNVERIFIED | **Admin checks depend on `stuvity` schema being exposed to PostgREST** for `rpc("is_admin")`; fails closed (safe) but a silent admin DoS if schema not exposed. |

### 2.4 Timetable / Data Integrity (`src/app/(app)/punctual-pandit/page.tsx`)

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 29 | HIGH | CONFIRMED | **Timetable conflict prevention is client-side only, no DB constraint.** `overlaps()` and `generateWeek()` run in-browser against an in-memory week snapshot; inserts go straight to `study_sessions`; no EXCLUDE/gist constraint, no server-side validation. Two tabs/devices or stale data → overlapping sessions, defeating the "conflict-free" headline feature. |
| 30 | HIGH | CONFIRMED | **Home "Today" uses UTC date key while Pandit uses local date — streak/timetable mismatch.** `new Date().toISOString().slice(0,10)` (Home) is UTC calendar day; Pandit uses local `d.getDate()`. For IST (UTC+5:30), between 00:00–05:29 the Home dashboard queries yesterday's sessions → stale "Today's Progress" / streak. |
| 31 | LOW | UNVERIFIED | **Pandit's 7-day window computed once (`useMemo([])`)** goes stale across midnight until reload. |

### 2.5 Android TWA & PWA

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 32 | HIGH | CONFIRMED | **Malformed intent category in TWA deep-link filter.** `AndroidManifest.xml` line 74 declares `android:name="android:intent.category.BROWSABLE"` (colon instead of dot). Doesn't match `Intent.CATEGORY_BROWSABLE` → browser-initiated deep links don't resolve, digital asset links autoVerify won't run. Single highest-impact TWA fix. |
| 33 | HIGH | CONFIRMED | **No service worker: zero offline capability.** No sw.js, no registration; PWA manifest exists but the runtime half is missing. TWA shows browser's "site can't be reached" offline; Chrome installability criteria unmet. Undercuts intermittent-connectivity student value prop. |
| 34 | MEDIUM | UNVERIFIED | **assetlinks.json pins one cert fingerprint; CI never validates it against the signed APK.** Debug keystore mismatch → silent fallback to Custom Tabs; future keystore rotation breaks deep links with no signal. |
| 35 | MEDIUM | UNVERIFIED | **versionCode/versionName hardcoded (1 / 1.0.0) and never bumped** — updates/redistribution across APK builds break. |
| 36 | LOW | UNVERIFIED | **PWA theme_color (#176B52) vs TWA colorPrimary (#101D17) mismatch.** |
| 37 | LOW | UNVERIFIED | **TWA URL/host hardcoded to production domain** — preview/staging TWA cannot verify asset links. |

### 2.6 Electron Desktop (`desktop/`)

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 38 | MEDIUM | UNVERIFIED | **No Windows code signing** (`signAndEditExecutable:false`, no certificate) → SmartScreen "unknown publisher", AV false positives. |
| 39 | MEDIUM | UNVERIFIED | **No update mechanism** — no electron-updater, no publish config, version pinned at 1.0.0. |
| 40 | MEDIUM | UNVERIFIED | **Build output incomplete** — only NSIS intermediate; final `StuVity-Setup.exe` / `StuVity-Portable.exe` artifacts not produced. |
| 41 | LOW | UNVERIFIED | **openSafeExternal permits non-TLS http:// links** (inconsistent with otherwise strict https-only posture). |
| 42 | LOW | UNVERIFIED | **Offline fallback is a static manual-retry page** with no connectivity detection; retry target hardcoded. |
| 43 | LOW | UNVERIFIED | **Supabase allowlist wildcard `*.supabase.co` is broad** (low given sandboxed renderer). |
| 44 | LOW | UNVERIFIED | **Renderer security posture is sound (positive)** — contextIsolation, no nodeIntegration, sandbox, allowlist, no preload/IPC (also means no OS keychain/native features). |

### 2.7 Design System, Tokens & Visual Fidelity

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 45 | HIGH | CONFIRMED | **Raw Tailwind palette colors bypass the semantic token system in core components.** Button danger, Badge/Alert tones, Input/Textarea/Select error paths, footer, home hero all hardcode emerald/amber/stone/red hues; the semantic `--sv-alert/--sv-danger/--sv-positive/--sv-accent` tokens are dead code. State/validation/feedback colors don't follow the "three palettes" promise. |
| 46 | HIGH | CONFIRMED | **Two competing surface systems mixed within same pages.** Glass-based `Card` (hardcoded cream HSL + backdrop blur, used in 18 files) vs flat token surfaces `bg-surface`/`bg-surface2` (6 files); gyani-baba page mixes glass Card with flat-surface input/chips → incoherent fills within one view. |
| 47 | HIGH | CONFIRMED | **Padhaku Corner auto-redirect after 1450ms contradicts the calm editorial philosophy and fails WCAG 2.2.1/3.2.5.** `window.location.assign` on load, not gated by `prefers-reduced-motion`; "Stay here" button competes against a fast timer; also defeats the module's own "View popular downloads" affordance. |
| 48 | MEDIUM | UNVERIFIED | **Hardcoded hex literals duplicate palette values outside globals.css** (startup-splash, home hero, ui.tsx accent, brand.tsx shadow) — already semantically wrong in Forest Night; create drift risk. |
| 49 | MEDIUM | UNVERIFIED | **Warm Linen swatch in theme switcher misrepresents the actual palette** (`#1E7A5F` matches Oat, not sand tokens). |
| 50 | MEDIUM | UNVERIFIED | **Glass utilities are palette-blind** — hardcode a single warm cream regardless of the active light palette (Sage Oat's cool botanical paper never carried by glass). |
| 51 | MEDIUM | UNVERIFIED | **Heading grammar drifts** — admin/downloads/support use extrabold plain h1/h3 instead of the editorial SectionTitle/eyebrow rhythm. |
| 52 | LOW | UNVERIFIED | **Glass utilities hardcode light-theme colors and rely on a fragile `html.dark` override** (coupled to class name, not `data-theme`). |
| 53 | LOW | UNVERIFIED | **PWA manifest only models oat/night; Warm Linen unrepresented for browser chrome.** |
| 54 | LOW | UNVERIFIED | **Opportunity (positive):** the editorial/botanical visual direction is unusually well-expressed — the design system itself is a strong baseline; the gaps are within an otherwise faithful system. |

### 2.8 Accessibility & Interaction

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 55 | HIGH | CONFIRMED | **No focus trap in modals/dialogs.** Mobile drawer, Cmd+K search modal, account menu, theme dropdown all let Tab escape to background content; dialogs declare `aria-modal` without making background inert; focus not moved into overlays on open (minor exception: search modal has autoFocus). Account menu lacks arrow-key/roving-tabindex behavior. |
| 56 | HIGH | CONFIRMED | **Nested interactive elements: `<button>` inside `<a>/<Link>`.** Home hero CTAs and Telegram card wrap a button inside an anchor — invalid HTML, double activation/focus, two tab stops. |
| 57 | HIGH | CONFIRMED | **No skip-to-content link (WCAG 2.4.1).** AppShell and auth layout render sticky headers before `<main>`; keyboard/SR users must tab through full nav on every page. |
| 58 | MEDIUM | UNVERIFIED | **Gyani Baba chat has no live region** — new responses/busy state/errors not announced; chat input has no label (placeholder only). |
| 59 | MEDIUM | UNVERIFIED | **Admin Resources delete button has no accessible name** (icon-only, Icon is aria-hidden) — WCAG 4.1.2. |
| 60 | MEDIUM | UNVERIFIED | **Account menu lacks keyboard navigation; focus not moved/restored.** |
| 61 | LOW | UNVERIFIED | **Contrast risk for small labels on translucent glass / decorative gradient banner** (footer "STUVITY" banner effectively unreadable decorative text exposed to SRs). |
| 62 | LOW | UNVERIFIED | **Positive:** reduced-motion and focus-visible are implemented well (global reduce rule, Reveal/StartupSplash short-circuit, real labels, aria-hidden icons, mostly-aria-labeled icon actions). |

### 2.9 UX / Responsive & Touch

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 63 | MEDIUM | UNVERIFIED | **Mobile quick-jump search is an unlabeled 36px icon button** (<44px min target; ⌘K affordance hidden on phones). |
| 64 | MEDIUM | UNVERIFIED | **Bottom phone dock tab targets cramped** — 10px labels, ~38–43px hit area, compressed across 5 items. |
| 65 | MEDIUM | UNVERIFIED | **Redundant dual persistent mobile nav** — top pill hamburger drawer duplicates the bottom dock (two competing nav systems). |
| 66 | MEDIUM | UNVERIFIED | **Timetable row action buttons are 40px icon-only targets** packed next to delete, no confirm. |
| 67 | MEDIUM | UNVERIFIED | **Onboarding chips are small (~34px); finish allows empty goal / zero subjects.** |
| 68 | LOW | UNVERIFIED | **Phone chat send control loses label; suggestion chips tiny (~32px); chat fixed h-[64dvh] can hide under keyboard.** |

### 2.10 Infrastructure, Tests & CI

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 69 | CRITICAL | CONFIRMED | **No test framework or test script exists anywhere in the project.** package.json has no test runner in devDependencies; zero `*.test.*`/`*.spec.*` files (excluding node_modules); no jest/vitest/playwright/cypress config; no `test` script. Entire app ships with no automated verification. |
| 70 | HIGH | CONFIRMED | **CI pipeline runs typecheck/lint/build but has no test job.** `build-apps.yml` web-check runs `tsc --noEmit` + lint + build; no tests; android/windows jobs depend on web-check but run no tests either. Regressions can merge to main and deploy undetected. |
| 71 | HIGH | CONFIRMED | **API route handlers have extensive untested validation/auth/error branching** — gyani route has 11+ control-flow branches (400/401/429/503/502/500), subscription event-types, admin stats aggregation math — all uncovered. |
| 72 | MEDIUM | UNVERIFIED | **Security-critical redirect logic untested** (getSafeNextPath open-redirect guard, getSafeOrigin origin pinning, canonical-host middleware). |
| 73 | MEDIUM | UNVERIFIED | **Gemini rate-limiting business logic untested** (sliding-window boundaries, error-fallback path that silently disables limiting). |
| 74 | MEDIUM | UNVERIFIED | **No database/RLS policy tests** for the Supabase schema (profiles_select_self, ai_usage_user, resources_select, etc.). |
| 75 | MEDIUM | UNVERIFIED | **No E2E browser tests** for core journeys (auth, guest demo, Gyani chat, subscription, admin, canonical redirect). |
| 76 | LOW | UNVERIFIED | **No test infrastructure for mobile (Gradle) or desktop (Electron) surfaces.** |
| 77 | LOW | UNVERIFIED | **Pure utility functions untested** (cx.ts, constants.ts, config.ts, isSupabaseConfigured/getAuthRedirectUrl). |

### 2.11 Compliance — India DPDP Act & Children's Data

| # | Sev | Status | Finding |
|---|-----|--------|---------|
| 78 | HIGH | CONFIRMED | **No verifiable parental consent for children (DPDP Act s.9).** Target audience is grades 8–12 (mostly under 18). Registration collects no age gate, no DOB, no consent checkbox/VPC flow. Terms merely state permission is assumed; no mechanism to obtain/record consent. Profiles schema has no consent fields. |
| 79 | HIGH | CONFIRMED | **Minors' chat content sent verbatim to Google Gemini, contradicting the "anonymized counts" claim.** No PII filter/redaction before payload leaves; guest mode sends unauthenticated minors' messages with no consent trace. |
| 80 | HIGH | CONFIRMED | **Privacy policy lacks child-specific safeguards and DPDP notice elements** — no children's-data section, no parental rights, no DPO/grievance officer (only a generic Gmail), English-only notice (Hindi offered as UI language but not for notice). |
| 81 | MEDIUM | UNVERIFIED | **Privacy policy promises deletion on account deletion, but no self-service deletion exists** — settings AccountTab is read-only; only admin RLS delete primitive exists. DPDP-style right to erasure unreachable; no retention schedule documented. |
| 82 | MEDIUM | UNVERIFIED | **Support form collects direct identifiers from unauthenticated users including minors** with no retention cap (user_id NULL allowed by policy). |
| 83 | LOW | UNVERIFIED | **"Anonymized counts" representation inaccurate** — ai_usage rows are keyed by user_id and store mode/subject per request; linked to individual minor, not anonymized. |

---

## 3. Combined Priority Action List (what to fix first)

**Tier 0 — Stop the bleed (security / cost / compliance, do now):**
1. **Fix guest rate-limit bypass** — apply a per-guest sliding window keyed by a hash of `guestId` (+ IP), record guest usage, bound concurrency. (Findings 2, 22, 5)
2. **Fix fail-open + non-atomic rate limiter** — make the limit atomic (advisory lock or single count+insert SQL), treat limiter DB errors as fail-closed (429/503). (Findings 3, 4)
3. **Record real token usage** — read `usageMetadata.promptTokenCount/candidatesTokenCount` from the Gemini response (fallback estimate chars/4); stop writing message/char counts into `tokens_in/tokens_out`. (Findings 1, 84)
4. **Add upstream timeout/retry/fallback** — AbortController timeout (~30s) + bounded retry with backoff on 429/5xx + fallback model/cached response; read/log upstream error bodies and map 429/400 distinctly. (Findings 6, 10)
5. **Fix subscription self-grant** — never derive `active`/`expires_at` from a client POST; mark active only after a verified payment event (Razorpay/Stripe); enforce server-side entitlement checks; treat the current endpoint as demo-only. (Findings 20, 21)
6. **Close the storage-bucket leak** — restrict `stuvity_books_select` to admins or bind to the resource `published` flag; serve all content via the signed-URL server route; stop exposing `storage_path` broadly. (Finding 23)
7. **Add verifiable parental consent + DPDP notice fixes** — age/DOB declaration at signup, guardian verification flow, stored consent record; add children's-data privacy section, DPO/grievance officer, bilingual notice; add a self-service account-deletion flow. (Findings 78, 80, 81)

**Tier 1 — Ship correctness & resilience (next sprint):**
8. **Fix the TWA intent category** — `android:name="android.intent.category.BROWSABLE"`. (Finding 32)
9. **Add a service worker** — precache app shell/key routes with offline fetch fallback; register in root layout; unblocks PWA install. (Finding 33)
10. **Enforce conflict-free timetable server-side** — EXCLUDE USING gist constraint on `(user_id, session_date, tstzrange(...))` or an atomic server re-check endpoint. (Finding 29)
11. **Unify date keys** — make Home's `todayKey` local-date based to match Pandit (or share a tz-consistent key). (Finding 30)
12. **Validate/whitelist prompt fields** — allow `mode`∈{easy,detailed,exam,revision,practice}, `language`∈{en,hi}, classLevel range; truncate/quote subject/stream; build the mode→instruction map so the 5 modes diverge. (Findings 8, 9)
13. **Add maxOutputTokens + per-mode generationConfig** + daily/monthly caps and plan tiers. (Finding 7)

**Tier 2 — Platform hardening:**
14. Adopt Vitest + Playwright; add `test` scripts; wire a CI test job as a required gate before build; add tests for admin auth, rate-limiter, redirect guards, subscription gating. (Findings 69–77)
15. Fix accessibility block: focus traps, skip-to-content link, nested `<button>`-in-`<a>` removal, live region on Gyani chat, accessible names on icon-only buttons. (Findings 55–58)
16. Fix the Padhaku Corner auto-redirect (explicit action required or reduced-motion-gated countdown). (Finding 47)
17. Reconcile the design system: route state colors through semantic tokens; pick one surface model (recommend `--sv-surface*`); fix hardcoded hex drift and the Warm Linen swatch. (Findings 45, 46, 48–52)
18. Fine-tune touch targets (44px min) and mobile nav consolidation; fix desktop signing/update/incomplete build; align PWA/TWA chrome colors. (Findings 34–44, 63–68)

---

## 4. Recommended Next-Step Implementation Plan

**Phase 1 (Week 1) — Security/cost stop-gap (Tier 0, items 1–7).**
- `src/lib/gemini/usage.ts`: make `getRateLimitInfo`/`appendUsage` atomic (advisory lock or a single RPC count+insert); add a `guest_usage` counter path; fail closed on DB error.
- `src/app/api/gyani/route.ts`: read `usageMetadata`; pass real tokens; add AbortController timeout + retry/fallback chain; log upstream error bodies; branch 429/400/5xx; validate/whitelist `mode`/`language`/`classLevel`/`subject`/`stream`; add `generationConfig.maxOutputTokens`; enforce per-plan daily caps.
- `src/app/api/subscription/route.ts`: neutralize the self-grant path for production (gate behind a payment-verification flag; document demo-only behavior), add server-side `has_active_subscription` RPC.
- Migration SQL: tighten `stuvity_books_select`; add consent fields + tables; support-request auth/IP policy; remove blanket `anon` default grants.
- Compliance: implement age gate + VPC flow; add children's-data/DPO bilingual notice; add self-service account deletion.

**Phase 2 (Week 2) — Correctness + TWA/PWA (Tier 1, items 8–13).**
- Fix `AndroidManifest.xml` category; add service worker; add timetable exclusion constraint + server-side conflict endpoint; unify date keys; implement the 5-mode instruction map.
- Follow with a manual smoke pass on Android app-links and offline TWA behavior.

**Phase 3 (Weeks 3–4) — Test infrastructure (Tier 2, item 14).**
- Introduce Vitest (node + jsdom environments) + Playwright; write tests for: route branch status codes, rate limiter window/fallback, auth routes, admin RLS behavior (pgTAP/supabase start), and E2E core journeys. Add a `test` CI job and make it a required branch-protection check.
- Add a build-time check that asserts the TWA APK signing fingerprint matches `assetlinks.json`.

**Phase 4 (Weeks 4–5) — UX/design/accessibility closure (Tier 2, items 15–18).**
- Focus traps, skip link, nested-control fixes, live region; remove auto-redirect; route colors through tokens; consolidate the surface model; bump touch targets; consolidate mobile nav; desktop signing/update/artifact completeness; PWA/TWA chrome alignment.

**Definition of done:** all Tier 0 items resolved, test job green in CI, TWA deep links verified on a device, and a DPDP-consent-enabled registration flow in place before any real monetization.

---

## 5. Summary

StuVity has a genuinely strong design system and a clean, well-sandboxed client architecture — but its production readiness is blocked by the data-plane and governance layers. The most urgent cluster is the AI cost/abuse control plane: guest traffic bypasses rate limiting entirely, the limiter is both non-atomic and fail-open, and "usage" accounting writes message/character counts instead of real token counts, so every cost, quota, and billing decision derived from `ai_usage` is wrong. Monetization is similarly trust-the-client: any signed-in user can self-grant a lifetime Pro subscription with no payment verification, so the paywall and any plan-tier claims are fiction until a real payment flow exists. Adding to this, the product has zero automated tests — no runner, no suite, no CI test job — leaving the security-critical branching logic (admin auth, rate limiting, redirect guards, conflict detection) unprotected against regression. For a minor-facing product, DPDP compliance is materially incomplete: no verifiable parental consent, no DPO/grievance officer, a children's-data privacy gap, and minors' raw chat content forwarded verbatim to Gemini. The good news: the highest-impact mobile fix is a one-character typo (the TWA intent category), the desktop renderer posture is exemplary, and the visual/UX layer is near-shipping. The decisive next moves are: plug the guest/fail-open rate-limit holes, record real token usage, neutralize the subscription self-grant, add the offline/streaming/TWA correctness fixes, build the test suite, and stand up the parental-consent flow before any real monetization.
