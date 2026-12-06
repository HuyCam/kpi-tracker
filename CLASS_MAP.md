# Class map

This is a file-by-file map of the Weekly KPIs codebase. It covers what each module is for, what it exports, its inputs, what it imports, and who uses it. It also covers the database schema and the core types. For the project overview and setup, see [README.md](README.md).

The live schema is `supabase/migrations/0002_metrics.sql`: `metrics` (definition and home cadence), `metric_facts` (one dated log), and `weekly_reviews` (Sunday notes). Scores are computed from fact dates. Sections below that still name `kpis`, `weekly_entries`, or `log_kpi()` describe the previous layout.

**Legend:** **RSC** = React Server Component (renders on the server). **Client** = has `"use client"`. **Server Action** = file has `"use server"`. **Shared** = no directive, so it renders on the server when imported by a server file. `@/` is the project root (see `tsconfig.json` paths).

---

## Dependency graph

```mermaid
flowchart TD
  %% ---------- entry / routing ----------
  PX["proxy.ts"] --> LSP["lib/supabase/proxy.ts"]

  subgraph Pages["app/ (routes)"]
    RL["app/layout.tsx"]
    AL["app/(app)/layout.tsx"]
    DASH["app/(app)/page.tsx  /"]
    LOG["app/(app)/log/page.tsx"]
    REV["app/(app)/review/page.tsx"]
    HIST["app/(app)/history/page.tsx"]
    LP["app/login/page.tsx"]
    LF["app/login/LoginForm.tsx"]
    MAN["app/manifest.ts"]
  end

  subgraph Actions["Server Actions"]
    ACT["app/actions.ts"]
    LACT["app/login/actions.ts"]
  end

  subgraph Components["components/"]
    TW["ThisWeek"]
    PP["PeriodProgress"]
    TC["TrendChart"]
    RF["ReviewForm"]
    LE["LogEditor"]
    WN["WeekNav"]
    SB["SetupBanner"]
    TB["Topbar"]
    TAB["TabBar"]
    NAV["nav"]
    TT["ThemeToggle"]
    TO["Toast"]
    LG["Logo"]
    SWR["ServiceWorkerRegister"]
  end

  subgraph Lib["lib/"]
    DATA["data.ts"]
    STATS["stats.ts"]
    WP["weekParam.ts"]
    ENT["entries.ts"]
    KPI["kpi.ts"]
    REVQ["review.ts"]
    CFG["config.ts"]
    WK["weeks.ts"]
    LSS["supabase/server.ts"]
    LSP
  end

  subgraph Supabase["Supabase"]
    SBAUTH["Auth"]
    SBDB[("Postgres + RLS<br/>kpis · weekly_entries · daily_logs<br/>log_kpi()")]
  end

  RL --> SWR
  AL --> TB & TAB & TO & CFG & WK
  DASH --> TW & PP & TC & RF & SB & DATA & STATS & ENT & KPI & CFG & WK
  LOG --> LE & WN & SB & DATA & STATS & WP & ENT & CFG & WK
  REV --> RF & WN & SB & DATA & STATS & WP & ENT & KPI & CFG & WK
  HIST --> SB & DATA & STATS & ENT & KPI & REVQ & CFG & WK
  LP --> LF & LG & TT & CFG & WK
  LF --> LACT

  TW --> ACT & TO & KPI
  LE --> ACT & TO & KPI
  RF --> ACT & TO & REVQ & CFG & ENT
  TB --> ACT & LG & NAV & TT
  TAB --> NAV
  PP --> KPI & CFG
  TC --> KPI & CFG

  ACT --> LSS & ENT & KPI & WK
  LACT --> LSS & CFG
  DATA --> LSS & ENT & KPI
  STATS --> CFG & ENT & KPI & WK
  WP --> CFG & WK
  ENT --> KPI
  KPI --> CFG
  CFG --> WK
  LSS --> CFG
  LSP --> CFG

  LSS --> SBAUTH & SBDB
  LSP --> SBAUTH
```

Layering rule: **pages → components → lib → Supabase**. Components never call Supabase directly. Reads go through `lib/data.ts`, and writes go through the Server Actions in `app/actions.ts` and `app/login/actions.ts`. `public/sw.js` is standalone and imports nothing.

---

## Core types

| Type | Defined in | Shape |
| --- | --- | --- |
| `KpiSlug` | `lib/kpi.ts` | `"leetcode" \| "workout" \| "english"` (from `KPI_SLUGS`) |
| `Kpi` | `lib/kpi.ts` | `{ slug: KpiSlug; name: string; shortName: string; unit: string; suffix: string; weeklyTarget: number; step: number; decimals: number; color: string; sortOrder: number; token: "lc" \| "wo" \| "en" }` |
| `KpiRow` | `lib/kpi.ts` | Raw `kpis` row: `{ slug: string; name: string \| null; unit: string \| null; weekly_target: number \| string \| null; color: string \| null; sort_order: number \| null; log_step?: number \| string \| null }` |
| `WeeklyEntry` | `lib/entries.ts` | `{ week_start: string; leetcode: number; workout_hours: number; english_sessions: number; reflect_targets: string \| null; reflect_consistency: string \| null; reflect_progress: string \| null; adjustment: string \| null; reviewed_at: string \| null; updated_at: string \| null }` |
| `AppData` | `lib/data.ts` | `{ kpis: Kpi[]; entries: WeeklyEntry[]; seeded: boolean; error: string \| null }` |
| `PeriodState` | `lib/stats.ts` | `{ periodStart: string; today: string; currentWeekStart: string; rawWeek: number; week: number; status: "before" \| "active" \| "after"; weeksElapsed: number; daysLeftInWeek: number }` |
| `ActionResult` | `app/actions.ts` | `{ ok: true; message?: string } \| { ok: false; error: string }` |
| `LoginState` | `app/login/actions.ts` | `{ error: string } \| null` |
| `NavItem` | `components/nav.tsx` | `{ href: string; label: string; icon: React.ReactNode }` |

**Conventions:** dates are `"YYYY-MM-DD"` strings, handled as UTC-midnight `Date`s. `week_start` is always a Sunday. KPI slugs map to entry columns through `ENTRY_COLUMN` (`leetcode → leetcode`, `workout → workout_hours`, `english → english_sessions`). The UI colors each KPI with the theme-aware CSS variables `--lc`, `--wo`, and `--en` (via `Kpi.token`), not the stored hex `color`.

---

## Root

### `proxy.ts`
- **Purpose:** the Next.js 16 request proxy (formerly `middleware.ts`) and the auth gate for every route.
- **Exports:**
  - `proxy(request: NextRequest): Promise<NextResponse>` delegates to `updateSession`.
  - `config.matcher` matches everything except `_next/static`, `_next/image`, `favicon.ico`, `manifest.webmanifest`, `sw.js`, `offline.html`, `icons/`, `fonts/`, and image or font file extensions.
- **Depends on:** `lib/supabase/proxy.ts`. **Used by:** the Next.js runtime.

---

## `app/` (routes, layouts, Server Actions)

### `app/layout.tsx` (RSC, root layout)
- **Purpose:** the `<html>` shell. It sets the metadata (title, Apple web-app settings, icons, `robots: noindex`), the viewport (`viewportFit: "cover"`, `themeColor`), and an inline script that applies the saved or system theme before first paint (`localStorage.theme` sets `html[data-theme]` and the `theme-color` meta). It imports `globals.css`.
- **Exports:** `metadata`, `viewport`, `default RootLayout({ children })`.
- **Depends on:** `components/ServiceWorkerRegister`, `./globals.css`.

### `app/globals.css`
- **Purpose:** the design system, ported from the approved mockup: Inter `@font-face` from `/fonts`, light and dark tokens (`--bg`, `--text`, `--lc`, `--wo`, `--en`, `--ok`, `--behind`, and so on), and the layout classes (`.topbar`, `.view`, `.card`, `.kpi-card`, `.ring-*`, `.period-*`, `.bar-*`, `.trend-*`, `.review-card`, `.field`, `.tabbar`, `.toast`, `.history-*`). Below the mockup styles is an "App additions" block for `.topnav`, `.banner`, `.login-*`, `.text-input`, `.week-nav`, `.stepper`, `.num-input`, `.mini-kpi.is-miss`, and `.history-actions`. The desktop breakpoint is `min-width: 840px`, where the tab bar hides and the top nav shows.

### `app/manifest.ts`
- **Purpose:** the PWA manifest, served at `/manifest.webmanifest`.
- **Exports:** `default manifest(): MetadataRoute.Manifest`. Name "Weekly KPIs", short name "KPIs", `display: standalone`, portrait orientation, `#F3F3F0` colors, icons 192, 512, and maskable 512.

### `app/(app)/layout.tsx` (RSC)
- **Purpose:** the shell for signed-in pages: `ToastProvider` › `.app` › `Topbar`, then the page, then `TabBar`.
- **Exports:** `default AppLayout({ children })`.
- **Depends on:** `components/Topbar`, `TabBar`, `Toast`; `lib/config` (`PERIOD_START`, `PERIOD_WEEKS`); `lib/weeks` (`formatPeriod`).

### `app/(app)/page.tsx` (RSC, Dashboard `/`)
- **Purpose:** the main dashboard. Sections, in order: SetupBanner, **This week** (week chips plus `ThisWeek`), **Period progress** (`PeriodProgress`), **Trend** (streak plus three `TrendChart`s with legends), and **Sunday review** (`ReviewForm` for the current week, `idPrefix="dash"`).
- **Exports:** `default DashboardPage()`.
- **Logic:**
  - Calls `loadAppData()` and `getPeriodState()`, then builds a lookup with `indexEntries`.
  - `currentIndex` is `-1` before the period, `15` after it, and `rawWeek - 1` during it.
  - The streak comes from `computeStreak`, and each KPI's period total from `periodTotal`.
  - Chip text is "Starts …", "Period complete", or "Week N of 16", plus "Ends today" or "N days left".
- **Depends on:** components `ThisWeek`, `PeriodProgress`, `TrendChart`, `ReviewForm`, `SetupBanner`; lib `config`, `data`, `entries.valueOf`, `kpi.num`, `stats`, `weeks`.

### `app/(app)/log/page.tsx` (RSC, `/log?week=`)
- **Purpose:** edit the exact totals for any week.
- **Exports:** `metadata`, `default LogPage({ searchParams: Promise<{ week?: string | string[] }> })`.
- **Logic:**
  - `resolveWeekParam` clamps the week between the period start and the current week.
  - The heading reads "Week N", "· This week", or "Outside the period".
  - Renders `LogEditor` with `key = week-updated_at`, so it resets after each save.
- **Depends on:** `LogEditor`, `SetupBanner`, `WeekNav`; lib `config`, `data`, `entries.valueOf`, `stats.getPeriodState`, `weekParam`, `weeks`.

### `app/(app)/review/page.tsx` (RSC, `/review?week=`)
- **Purpose:** the Sunday reflection for any week, with mini KPI tiles above the form.
- **Exports:** `metadata`, `default ReviewPage({ searchParams })`.
- **Logic:** tile classes are `is-met` (at or above target), `is-open` (current week), `is-partial` (at least 80%), or `is-miss`. It renders `ReviewForm` with `key=week` and `idPrefix="review"`.
- **Depends on:** `ReviewForm`, `SetupBanner`, `WeekNav`; lib `config`, `data`, `entries.valueOf`, `kpi.fmt/num`, `stats.getPeriodState`, `weekParam`, `weeks`.

### `app/(app)/history/page.tsx` (RSC, `/history`)
- **Purpose:** every week, newest first: the current week (or the last period week once the period is over) back to the period start, plus any other weeks that have entries.
- **Exports:** `metadata`, `default HistoryPage()`. There is also a local `summary(entry, kpis, inProgress)` that returns "Hit every target.", "Met 80% of every target.", "Below 80% on X, Y.", or `null` while a week is in progress.
- **Renders:** mini KPI tiles (same classes as Review), the reflection answers as a `<dl>` over `REVIEW_QUESTIONS`, and links to `/log?week=` and `/review?week=`.
- **Depends on:** `SetupBanner`; lib `config` (`BENCHMARK`, `PERIOD_START`, `PERIOD_WEEKS`), `data`, `entries` (`hasReflection`, `meetsAll`, `valueOf`), `kpi`, `review`, `stats`, `weeks`.

### `app/login/page.tsx` (RSC, `/login`)
- **Purpose:** the centered login card with the logo, the period label, `LoginForm`, and a floating `ThemeToggle`.
- **Exports:** `metadata`, `default LoginPage({ searchParams: Promise<{ next?: string }> })`. It passes `next` (default `"/"`) to the form.
- **Depends on:** `components/Logo`, `ThemeToggle`; `lib/config`, `lib/weeks.formatPeriod`; `./LoginForm`.

### `app/login/LoginForm.tsx` (Client)
- **Purpose:** a form with a hidden `next` field and a single `password` field (`type=password`, `autoComplete=current-password`). Errors show with `role="alert"`.
- **Exports:** `LoginForm({ next }: { next: string })`.
- **State:** `useActionState<LoginState, FormData>(signIn, null)`.
- **Depends on:** `./actions`.

### `app/login/actions.ts` (Server Action)
- **Exports:**
  - `type LoginState`
  - `signIn(_prev: LoginState, formData: FormData): Promise<LoginState>`
- **Logic:**
  1. Requires a password and a non-empty `OWNER_EMAIL`.
  2. Calls `supabase.auth.signInWithPassword({ email: OWNER_EMAIL, password })`.
  3. Maps errors to "Wrong password.", "email not confirmed", or "Couldn't reach Supabase…".
  4. On success it calls `redirect(safeNext(next))`. The local `safeNext` allows only same-app paths, never `//…` or `/login…`.
- **Depends on:** `lib/config.OWNER_EMAIL`, `lib/supabase/server.createClient`. **Used by:** `LoginForm`.

### `app/actions.ts` (Server Actions)
- **Exports:**

  | Function | Signature | What it does |
  | --- | --- | --- |
  | `logKpi` | `(slug: string, weekStart: string, amount: number) => Promise<{ ok: true; entry: WeeklyEntry } \| { ok: false; error: string }>` | Validates the slug, that the week is a Sunday, and that `0 < \|amount\| ≤ 100`. Calls `supabase.rpc("log_kpi", { p_week_start, p_kpi_slug, p_amount })`, then `revalidatePath("/", "layout")`. |
  | `saveWeek` | `(_prev: ActionResult \| null, formData: FormData) => Promise<ActionResult>` | Reads `week_start`, `leetcode`, `workout_hours`, `english_sessions` (each 0–999, rounded to 2 decimals) and upserts `weekly_entries` on `user_id,week_start`. |
  | `saveReview` | `(_prev: ActionResult \| null, formData: FormData) => Promise<ActionResult>` | Reads `week_start` plus `reflect_targets`, `reflect_consistency`, `reflect_progress`, `adjustment` (trimmed, at most 5000 chars, empty becomes `null`). Upserts them with `reviewed_at = now`. |
  | `signOut` | `() => Promise<never>` | Calls `supabase.auth.signOut()`, revalidates, and redirects to `/login`. |
  | `type ActionResult` | | see Core types |

- **Internal helpers:**
  - `requireUser()` gets claims through `getClaims()`, redirects to `/login` if there's no `sub`, and returns `{ supabase, userId }`.
  - `friendly(message)` rewrites network errors into a readable message.
  - `parseAmount(value)` validates the numbers.
- **Depends on:** `lib/entries`, `lib/kpi.isKpiSlug`, `lib/supabase/server`, `lib/weeks.isSunday`. **Used by:** `ThisWeek` (logKpi), `LogEditor` (saveWeek), `ReviewForm` (saveReview), `Topbar` (signOut).

---

## `components/`

| File | Kind | Export and props | Purpose | Depends on | Used by |
| --- | --- | --- | --- | --- | --- |
| `ThisWeek.tsx` | Client | `ThisWeek({ kpis: Kpi[]; weekStart: string; values: Record<KpiSlug, number> })` | Three `.kpi-card`s, each with an SVG progress ring (r=58, circumference 2π·58), the current value out of the target, a percentage, and a **+step** button. `useOptimistic` updates the ring instantly, then `logKpi` runs inside `useTransition` and a toast shows the result. There is also a local `Ring({ progress })` component. | `app/actions.logKpi`, `lib/kpi` (`fmt`, `num`), `Toast.useToast` | Dashboard |
| `PeriodProgress.tsx` | Shared | `PeriodProgress({ rows: { kpi: Kpi; total: number }[]; week: number; weeksElapsed: number; started: boolean })` | One `.period-row` per KPI with the total, a "Behind/Ahead by X" or "On pace" pill, an "Above/On/Below 80% pace" pill, and three bars. The **pace** bar runs to `weeklyTarget × weeksElapsed` with an 80% marker. The **12-week** and **16-week** bars have a "Now" marker and an 80% marker at `p80/t`. A local `Marker({ left, label, now })` component handles label alignment. | `lib/config`, `lib/kpi` (`fmt`, `num`, `periodTargets`) | Dashboard |
| `TrendChart.tsx` | Shared | `TrendChart({ kpi: Kpi; values: number[]; currentIndex: number })` | A 320×140 SVG with 16 weekly bars, a target line, a dashed 80% line, and x labels at 1/4/8/12/16. Future weeks are flat muted bars, and the current week is drawn at 0.7 opacity. Colors come from CSS variables, so it follows the theme without redrawing. | `lib/config.PERIOD_WEEKS`, `lib/kpi` | Dashboard |
| `ReviewForm.tsx` | Client | `ReviewForm({ weekStart: string; title: string; entry: WeeklyEntry \| undefined; idPrefix?: string = "rv" })` | The `.review-card` form with a hidden `week_start` and four textareas from `REVIEW_QUESTIONS`. Shows "Saved <date>", formatted in `TIME_ZONE` so the server and browser render the same text. A toast confirms the result. | `app/actions.saveReview`, `lib/config.TIME_ZONE`, `lib/entries` (type), `lib/review`, `Toast` | Dashboard, Review |
| `LogEditor.tsx` | Client | `LogEditor({ kpis: Kpi[]; weekStart: string; values: Record<KpiSlug, number> })` | Draft state for the three numbers, with −/+ steppers that change by `kpi.step` and never go below 0. The number inputs are named by `ENTRY_COLUMN`. Shows "Unsaved changes" when edited, and the Save week button submits to `saveWeek` through `useActionState`. | `app/actions.saveWeek`, `lib/kpi` (`ENTRY_COLUMN`, `num`), `Toast` | Log page |
| `WeekNav.tsx` | Shared | `WeekNav({ basePath: string; label: string; sublabel: string; prevWeek: string \| null; nextWeek: string \| null })` | Previous and next week arrow links to `${basePath}?week=…`, disabled when `null`. | `next/link` | Log, Review |
| `SetupBanner.tsx` | Shared | `SetupBanner({ error: string \| null; seeded: boolean })` | Shows a "Can't load your data" alert when `error` is set, a "Using default targets, run seed.sql" note when not seeded, and nothing otherwise. | none | All signed-in pages |
| `Topbar.tsx` | Client | `Topbar({ periodLabel: string })` | A sticky header with the brand (Logo, "Weekly KPIs", period label), the desktop `.topnav` pill links (active state from `usePathname`), `ThemeToggle`, and a sign-out form posting to `signOut`. | `app/actions.signOut`, `Logo`, `nav`, `ThemeToggle` | `(app)/layout` |
| `TabBar.tsx` | Client | `TabBar()` | The mobile bottom nav: four `Link`s with icons from `NAV_ITEMS` and `aria-current`. CSS hides it at ≥840px. | `nav` | `(app)/layout` |
| `nav.tsx` | Shared | `NAV_ITEMS: NavItem[]`, `isActive(pathname: string, href: string): boolean`, `type NavItem` | The Dashboard, Log, Review, and History routes with their SVG icons. `/` matches exactly, and other routes match by prefix. | none | Topbar, TabBar |
| `ThemeToggle.tsx` | Client | `ThemeToggle()` | Flips `html[data-theme]`, saves it to `localStorage.theme`, and updates the `theme-color` meta. The sun and moon icons swap through CSS. | none | Topbar, Login page |
| `Toast.tsx` | Client | `ToastProvider({ children })`, `useToast(): (message: string) => void` | A context provider plus one `.toast` element (`role=status`) that hides after 2.2 s. | none | `(app)/layout`; ThisWeek, LogEditor, ReviewForm |
| `Logo.tsx` | Shared | `Logo({ className?: string = "logo" })` | The three concentric ring arcs in the KPI colors. | none | Topbar, Login page |
| `ServiceWorkerRegister.tsx` | Client | `ServiceWorkerRegister()` | In production only, registers `/sw.js` with scope `/` after the page loads. Renders nothing. | none | Root layout |

---

## `lib/`

### `lib/config.ts` (shared, client-safe)
- **Purpose:** app constants and env parsing. `NEXT_PUBLIC_*` names are referenced literally so Next.js can inline them.
- **Exports:**
  - `PERIOD_WEEKS = 16`, `MILESTONE_WEEKS = 12`, `BENCHMARK = 0.8`
  - `PERIOD_START`: from `NEXT_PUBLIC_PERIOD_START`. Invalid values fall back to `2026-11-08`, and non-Sundays snap back to the previous Sunday.
  - `TIME_ZONE`: from `NEXT_PUBLIC_TIME_ZONE`, checked with `Intl`, falling back to `America/Chicago`.
  - `OWNER_EMAIL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`
- **Depends on:** `lib/weeks`. **Used by:** almost everything.

### `lib/weeks.ts` (shared, pure)
- **Purpose:** calendar-day math on `"YYYY-MM-DD"` strings at UTC midnight. Weeks start on Sunday.
- **Exports:**
  - `parseISO(iso: string): Date`
  - `toISO(date: Date): string`
  - `isISODate(value: unknown): value is string`
  - `addDays(iso: string, days: number): string`
  - `addWeeks(iso: string, weeks: number): string`
  - `weekStartOf(iso: string): string` returns the Sunday on or before the date.
  - `isSunday(iso: string): boolean`
  - `todayInTimeZone(timeZone: string, now?: Date): string`
  - `weekNumber(weekStart: string, periodStart: string): number` is 1-based.
  - `daysBetween(fromIso: string, toIso: string): number` (not used yet)
  - `formatWeekRange(weekStart: string): string` gives "Nov 15–21, 2026", "Nov 29 – Dec 5, 2026", or "Dec 27, 2026 – Jan 2, 2027".
  - `formatWeekRangeShort(weekStart: string): string` is the same without the year.
  - `formatPeriod(periodStart: string, weeks: number): string` gives "Nov 2026 – Feb 2027".
- **Depends on:** nothing. **Used by:** config, stats, weekParam, actions, pages.

### `lib/kpi.ts` (shared)
- **Purpose:** KPI definitions, defaults, targets, and number formatting.
- **Exports:**
  - `KPI_SLUGS` and `type KpiSlug`
  - `isKpiSlug(value: unknown): value is KpiSlug`
  - `ENTRY_COLUMN` maps each slug to its `weekly_entries` column.
  - `type Kpi`, `type KpiRow`
  - `DEFAULT_KPIS: Kpi[]`: LeetCode (7 problems, step 1, `lc`), Workout (3 hours, step 0.5, suffix `h`, 1 decimal, `wo`), English speaking (5 sessions, short name "English", step 1, `en`).
  - `mergeKpis(rows: KpiRow[] | null | undefined): Kpi[]` overlays DB rows on the defaults by slug (name, unit, weekly_target, log_step, color, sort_order), ignores unknown slugs, and sorts by `sortOrder`.
  - `ceilUnit(value: number): number` rounds up, ignoring floating-point noise.
  - `periodTargets(kpi: Kpi): { t12: number; t16: number; p80_12: number; p80_16: number }`
  - `fmt(value: number, decimals: number): string` uses fixed decimals when `decimals > 0`.
  - `num(value: number): string` gives a compact number such as `3` or `2.5`.
- **Depends on:** `lib/config`. **Used by:** entries, stats, data, actions, components, pages.

### `lib/entries.ts` (shared)
- **Purpose:** the `WeeklyEntry` model and helpers.
- **Exports:**
  - `type WeeklyEntry`
  - `ENTRY_SELECT`: the column list for `select()`.
  - `normalizeEntry(raw): WeeklyEntry` coerces numerics with `Number` (0 if invalid) and turns non-string text into `null`.
  - `emptyEntry(weekStart: string): WeeklyEntry` (not used yet)
  - `valueOf(entry: WeeklyEntry | undefined, slug: KpiSlug): number` returns 0 for a missing entry.
  - `hasReflection(entry: WeeklyEntry | undefined): boolean` is true if any of the four answers is non-blank.
  - `meetsAll(entry: WeeklyEntry | undefined, kpis: Kpi[], share: number): boolean` is true when every KPI is at least `share × weeklyTarget`.
- **Depends on:** `lib/kpi`. **Used by:** data, stats, actions, ReviewForm (type), pages.

### `lib/stats.ts` (shared)
- **Purpose:** period and progress calculations.
- **Exports:**
  - `type PeriodState`
  - `getPeriodState(now?: Date): PeriodState`: gets today in `TIME_ZONE` and the current Sunday. `status` is before, active, or after. `week` is clamped to 1–16. `weeksElapsed` is 0, `rawWeek`, or 16. `daysLeftInWeek` runs from 6 down to 0.
  - `periodWeekStarts(): string[]` returns the 16 Sundays.
  - `indexEntries(entries: WeeklyEntry[]): Map<string, WeeklyEntry>`
  - `periodTotal(entries: Map<string, WeeklyEntry>, slug: KpiSlug, upToWeek = 16): number`
  - `computeStreak(entries: Map<string, WeeklyEntry>, kpis: Kpi[], currentWeekStart: string): number` counts back from now while `meetsAll(…, 0.8)` holds. The current week counts only once it qualifies, and an unfinished week never breaks the streak. It looks back at most 520 weeks.
  - Re-exports `BENCHMARK`, `MILESTONE_WEEKS`, `PERIOD_WEEKS`.
- **Depends on:** config, entries, kpi (types), weeks. **Used by:** all signed-in pages.

### `lib/weekParam.ts` (shared)
- **Exports:** `resolveWeekParam(raw: string | string[] | undefined, currentWeekStart: string): { week: string; prevWeek: string | null; nextWeek: string | null }`. It snaps `?week=` to a Sunday and clamps it to the range from `min(PERIOD_START, currentWeek)` to `currentWeek`.
- **Depends on:** config, weeks. **Used by:** Log and Review pages.

### `lib/review.ts` (shared)
- **Exports:** `REVIEW_QUESTIONS`, a read-only tuple of `{ name, label, placeholder }` for `reflect_targets`, `reflect_consistency`, `reflect_progress`, and `adjustment`. It's kept out of the client component so Server Components can import the real array.
- **Used by:** `ReviewForm`, History page.

### `lib/data.ts` (`server-only`)
- **Exports:**
  - `type AppData`
  - `loadAppData(): Promise<AppData>`: runs two selects in parallel. `kpis` selects (slug, name, unit, weekly_target, color, sort_order, log_step) ordered by sort_order. `weekly_entries` selects `ENTRY_SELECT` ordered by week_start ascending. RLS returns only the signed-in user's rows. It never throws. Errors come back in `error`, and `seeded` is `kpis.length > 0`.
- **Depends on:** entries, kpi, supabase/server. **Used by:** all signed-in pages.

### `lib/supabase/server.ts`
- **Exports:** `createClient(): Promise<SupabaseClient>`. It is `createServerClient(URL, ANON_KEY)` from `@supabase/ssr`, wired to `next/headers` `cookies()`. `setAll` errors are swallowed in Server Components, where cookies are read-only.
- **Used by:** `lib/data`, `app/actions`, `app/login/actions`.

### `lib/supabase/proxy.ts`
- **Exports:** `updateSession(request: NextRequest): Promise<NextResponse>`.
  - Creates a request-scoped Supabase client that syncs cookies onto the response.
  - Calls `auth.getClaims()`, which validates or refreshes the JWT.
  - If there are no claims and the path isn't `/login`, redirects to `/login?next=<path>` (no `next` for `/`).
  - If there are claims and the path is `/login`, redirects to `/`.
  - Refreshed cookies are copied onto redirects.
- **Used by:** `proxy.ts`.

---

## `supabase/` (database)

### `supabase/migrations/0001_init.sql`
Re-runnable: it uses `create … if not exists` and `drop … if exists` throughout.

**Tables**

`public.kpis` holds the KPI definitions per user.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | `gen_random_uuid()` |
| `user_id` | uuid not null | default `auth.uid()`, FK to `auth.users(id)` on delete cascade |
| `slug` | text not null | check: `leetcode`, `workout`, or `english` |
| `name` | text not null | |
| `unit` | text not null | |
| `weekly_target` | numeric(8,2) not null | check `> 0` |
| `log_step` | numeric(8,2) not null | default 1, check `> 0` (one +tap) |
| `color` | text not null | default `#5b5ce6` |
| `sort_order` | integer not null | default 0 |
| `created_at`, `updated_at` | timestamptz | default `now()`; `updated_at` set by trigger |
| | | **unique (user_id, slug)** |

`public.weekly_entries` has one row per user per week.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid not null | default `auth.uid()`, FK to `auth.users` on delete cascade |
| `week_start` | date not null | check `extract(dow) = 0` (Sunday) |
| `leetcode`, `workout_hours`, `english_sessions` | numeric(8,2) not null | default 0, check `>= 0` |
| `reflect_targets` | text | Did I meet my weekly targets? |
| `reflect_consistency` | text | What helped / got in the way? |
| `reflect_progress` | text | Am I moving closer? Evidence? |
| `adjustment` | text | One adjustment for next week |
| `reviewed_at` | timestamptz | set by `saveReview` |
| `created_at`, `updated_at` | timestamptz | `updated_at` set by trigger |
| | | **unique (user_id, week_start)**; index `(user_id, week_start desc)` |

`public.daily_logs` is the audit trail of quick-log taps.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid not null | default `auth.uid()`, FK to `auth.users` on delete cascade |
| `kpi_slug` | text not null | same check as `kpis.slug` |
| `amount` | numeric(8,2) not null | |
| `logged_at` | timestamptz not null | default `now()`; index `(user_id, logged_at desc)` |
| `note` | text | |

**Triggers:** `kpis_set_updated_at` and `weekly_entries_set_updated_at` run `public.set_updated_at()` before each update.

**Row Level Security:** RLS is enabled on all three tables. Each table has four policies, `<table>_{select,insert,update,delete}_own`, for role `authenticated`:
- select and delete: `using ((select auth.uid()) = user_id)`
- insert: `with check ((select auth.uid()) = user_id)`
- update: `using (…)` and `with check (…)` with the same condition

**Grants:** `revoke all … from anon` (signed-out requests get no table access). `grant select, insert, update, delete … to authenticated`.

**Function:** `public.log_kpi(p_week_start date, p_kpi_slug text, p_amount numeric, p_note text default null) returns public.weekly_entries`
- `language plpgsql`, `security invoker` (RLS applies), `set search_path = ''`.
- Raises an error if `auth.uid()` is null, if the slug is unknown, or if the amount is null or `|amount| > 100`.
- Inserts the `(uid, week)` row with `on conflict do nothing`, then adds the amount to the matching column clamped at 0, inserts a `daily_logs` row, and returns the updated row.
- `revoke all … from public, anon`; `grant execute … to authenticated`.

### `supabase/seed.sql`
- **Purpose:** inserts or updates the three KPIs for the owner, keyed on `(user_id, slug)`. It can be re-run safely.
- **Input:** a `do $$ … $$` block. Set `owner_id` to the User UID, or leave it as zeros and set `owner_email`, which it looks up in `auth.users` without regard to case. It raises a clear error if the user isn't found.
- **Rows:** `leetcode` (LeetCode, problems, 7, step 1, `#5b5ce6`, 1), `workout` (Workout, hours, 3, step 0.5, `#0e9f6e`, 2), `english` (English speaking, sessions, 5, step 1, `#d97706`, 3).

---

## `public/sw.js` (service worker)
- **Purpose:** a minimal service worker for installability and an offline fallback. It's plain JS with no imports and is excluded from ESLint. Registered by `ServiceWorkerRegister`, and served with `Cache-Control: no-cache` from `next.config.ts`.
- **Constants:** `VERSION = "v1"`, `CACHE = "kpi-static-v1"`. `PRECACHE` holds `/offline.html`, the 192, 512, and apple-touch icons, and both Inter woff2 files.
- **Handlers:**
  - `install` precaches those files, then calls `skipWaiting()`.
  - `activate` deletes old `kpi-static-*` caches, then calls `clients.claim()`.
  - `fetch` only handles same-origin `GET`s. **Navigations** always go to the network and fall back to `/offline.html`. **`/_next/static/`, `/fonts/`, `/icons/`** are cache-first and populate the cache. Everything else, including Supabase on its own origin, goes to the network untouched.
- **TODO(push):** Web Push reminders. These need VAPID keys, a `push_subscriptions` table, `push` and `notificationclick` handlers, and a scheduled sender.

---

## Other files

| File | Purpose |
| --- | --- |
| `next.config.ts` | `poweredByHeader: false`. Headers: `/sw.js` gets no-cache plus `Service-Worker-Allowed: /`, and all routes get `nosniff`, `Referrer-Policy`, and `X-Frame-Options: DENY`. |
| `eslint.config.mjs` | `eslint-config-next` core-web-vitals and TypeScript (flat config). Ignores `.next`, `out`, `build`, `next-env.d.ts`, `public/sw.js`. |
| `tsconfig.json` | Strict TypeScript, `moduleResolution: bundler`, `@/*` mapped to the project root. |
| `.env.example` | Template for the five `NEXT_PUBLIC_*` variables. |
| `public/offline.html` | Self-contained offline page that follows the system light or dark setting. |
| `public/icons/*` | `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (art inside the 80% safe zone), `apple-touch-icon.png` (180). |
| `public/fonts/*` | Inter variable woff2, Latin and Latin-ext. |
| `scripts/icon.svg`, `scripts/generate-icons.mjs` | Icon source art and a Playwright script that renders the PNG sizes (`PLAYWRIGHT_PATH` env optional). |
