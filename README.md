# Weekly KPIs

## Project context

### Purpose

This is a personal tracker for Huy's weekly life KPIs from **November 2026 to February 2027**. The goal is to build consistent habits for career growth, physical health, and English fluency.

| KPI | Weekly target | 12-week total (80%) | 16-week total (80%) |
| --- | --- | --- | --- |
| LeetCode | 7 problems (solved and understood) | 84 (68) | 112 (90) |
| Workout | 3 hours (badminton, strength, or other intentional exercise) | 36 h (29 h) | 48 h (39 h) |
| English speaking | 5 sessions (at least 15 min of active speaking each) | 60 (48) | 80 (64) |

- **Consistency benchmark.** Aim for at least **80%** of each target across the period rather than perfection every week. The 80% totals are rounded up to whole units. The streak counts consecutive weeks where every KPI reaches at least 80% of its weekly target.
- **Sunday review (10–15 min).** Each week gets four reflection questions, saved with that week:
  1. Did I meet my weekly targets?
  2. What helped me stay consistent, and what got in the way?
  3. Am I moving closer to my goals? What evidence shows that?
  4. What one adjustment will I make next week?
- **Principle:** Reflect → Learn → Adjust → Improve.

### Single-user design

There is exactly one account: the owner. Public sign-up is turned off in Supabase, there is no sign-up screen, and the login page asks only for a password. Every row in the database carries a `user_id`, and Row Level Security limits each table to `user_id = auth.uid()`. The schema would support more users, but the app is built and secured for one.

### Architecture

- **Next.js 16 (App Router, TypeScript) on Vercel.** Pages are Server Components that read data for each request. Writes go through Server Actions. `proxy.ts` is the auth gate. The UI is plain CSS ported from the approved mockup (Inter, light/dark theme, mobile bottom nav).
- **Supabase.** Postgres stores the data, Supabase Auth handles email and password sign-in, and Row Level Security guards every table. The browser and server use the public anon/publishable key. Access is enforced by your session plus RLS, not by keeping the key secret. There is no custom backend server.
- **PWA.** `app/manifest.ts` serves the web app manifest, there are icons for iOS and Android, and `public/sw.js` is a minimal service worker. It makes the app installable to the Home Screen and shows an offline page when there's no connection. It never caches data.

### Request and data flow

```mermaid
flowchart LR
  subgraph Phone_or_Browser["Phone / browser (PWA)"]
    UI["Pages + client components<br/>(rings, +1 buttons, forms)"]
    SW["sw.js<br/>(static cache, offline page)"]
  end

  subgraph Vercel["Vercel (Next.js 16)"]
    PX["proxy.ts<br/>updateSession()"]
    RSC["Server Components<br/>/, /log, /review, /history"]
    SA["Server Actions<br/>logMetric, saveWeek, saveReview,<br/>signIn, signOut"]
  end

  subgraph Supabase
    AUTH["Supabase Auth<br/>(email + password)"]
    DB[("Postgres + RLS<br/>metrics, metric_facts, weekly_reviews")]
    RPC["set_week_totals()<br/>(security invoker)"]
  end

  UI -- "every request" --> PX
  PX -- "getClaims() refreshes the session cookie" --> AUTH
  PX -- "no session: redirect" --> LOGIN["/login"]
  PX -- "signed in" --> RSC
  RSC -- "loadAppData(): select own rows" --> DB
  UI -- "form submit / +1 tap" --> SA
  SA -- "signInWithPassword(OWNER_EMAIL, password)" --> AUTH
  SA -- "insert metric_facts / upsert weekly_reviews" --> DB
  SA -- "rpc('set_week_totals')" --> RPC
  RPC --> DB
  SA -- "revalidatePath('/')" --> RSC
  SW -. "caches /_next/static, /icons, /fonts only" .- UI
```

### Key decisions

- **Password-only login.** The account email lives in `NEXT_PUBLIC_OWNER_EMAIL`. The `signIn` server action calls `signInWithPassword` with that email and the typed password, so the user types only a password. Supabase still verifies it, and RLS still applies. Use a new password just for this app.
- **`proxy.ts`, not `middleware.ts`.** Next.js 16 renamed the middleware convention to `proxy`. It refreshes the Supabase session on every request, redirects signed-out visitors to `/login?next=…`, and sends signed-in visitors away from `/login`. The PWA files (manifest, `sw.js`, icons, fonts, `offline.html`) are excluded so they load before sign-in.
- **Time zone env (`NEXT_PUBLIC_TIME_ZONE`).** Vercel runs in UTC, so "which week is today" would otherwise roll over on Saturday evening in Chicago. Dates are handled as plain `YYYY-MM-DD` days at UTC midnight, so daylight-saving changes don't shift them. Weeks start on Sunday.
- **Why facts instead of a weekly total.** Each + tap inserts one row dated today, so two phones cannot overwrite each other. Week, month, quarter, and year totals are sums of those dates. `set_week_totals()` writes one adjustment when you type an exact week total. It runs as the caller (`security invoker`), so RLS still applies.
- **Defaults when not seeded.** If the `metrics` table is empty, the app uses built-in defaults (7 / 3 / 5) and shows a banner, so it never breaks.
- **Configurable period.** `NEXT_PUBLIC_PERIOD_START` (default `2026-11-08`) is snapped to a Sunday. The 12- and 16-week targets come from the weekly targets.

### Environment variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | none | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | none | Public anon or publishable key (never the service_role or secret key) |
| `NEXT_PUBLIC_OWNER_EMAIL` | yes | none | Email of the single Supabase user; the login screen fills it in |
| `NEXT_PUBLIC_PERIOD_START` | no | `2026-11-08` | First Sunday of the 16-week period (`YYYY-MM-DD`) |
| `NEXT_PUBLIC_TIME_ZONE` | no | `America/Chicago` | IANA zone used to decide the current week |

All of these are `NEXT_PUBLIC_*`, so they're baked in at build time. Redeploy on Vercel after changing them. Real values go in `.env.local`, which is git-ignored. `.env.example` is the template.

### Pages

- **Dashboard** (`/`): this week's progress rings with quick-log buttons, period progress against the 12- and 16-week targets with 80% pace markers, a weekly trend chart per KPI with the streak, and this week's Sunday review.
- **Log** (`/log?week=YYYY-MM-DD`): set the exact totals for any week.
- **Review** (`/review?week=YYYY-MM-DD`): the four reflection questions, saved per week.
- **History** (`/history`): every week with its numbers, a status summary, and the reflection.
- **Login** (`/login`): password only.

See [CLASS_MAP.md](CLASS_MAP.md) for a file-by-file map of the code, the database schema, and the core types.

### Status and roadmap

**Done**
- [x] Next.js 16 app with the approved design ported: light/dark theme, desktop top nav, and mobile bottom nav
- [x] Supabase schema with RLS, the `log_kpi()` RPC, and a seed script (tested on a local Postgres)
- [x] Password-only login, the route guard, and sign-out
- [x] Dashboard, Log, Review, and History pages
- [x] PWA manifest, icons, service worker, and offline page
- [x] `npm run build`, `lint`, and `typecheck` all pass

**Next**
- [ ] Test sign-in and logging against the real Supabase project
- [ ] Deploy to Vercel (import the repo, set the env vars) and install on the phone
- [ ] Push reminders ("Log today's workout", "Sunday review time"). See `TODO(push)` in `public/sw.js`.

---

## Setup

Do these in order. It takes about 15 minutes.

### 1. Create a Supabase project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**. The free plan is enough.
2. Pick a name (e.g. `kpi-tracker`), a database password (save it in your password manager; the app doesn't use it), and the region closest to you (e.g. *East US* or *Central US*).
3. Wait for the project to finish provisioning.

### 2. Run the migration

1. Open **SQL Editor** → **New query**.
2. Paste the whole of [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql) and click **Run**.
3. You should see "Success. No rows returned." This creates the original tables. Running it again is harmless.
4. Open a new query, paste the whole of [`supabase/migrations/0002_metrics.sql`](supabase/migrations/0002_metrics.sql), and click **Run**. This creates `metrics`, `metric_facts`, and `weekly_reviews`, copies any existing KPI rows into them, and adds `set_week_totals()`. Running it again is harmless.

### 3. Lock down sign-ups

In **Authentication**:

1. **Sign In / Providers** (called **Providers** or **Settings** in older dashboards): turn **off** "Allow new users to sign up". Nobody else can create an account.
2. **Email** provider: turn **off** "Confirm email". You'll create your user by hand, so no email ever gets sent.

### 4. Create your one user

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. **Email:** any address you like. It doesn't have to be a real inbox (e.g. `huy@kpi.local`). You'll put this same email in `NEXT_PUBLIC_OWNER_EMAIL`.
3. **Password:** a **new** password just for this app. Don't reuse your email or any other password. This is the only thing you'll type on the login screen.
4. Tick **Auto Confirm User** if you see it, then click **Create user**.
5. Click the new user and copy the **User UID**. You need it in the next step.

### 5. Seed your KPIs

1. Open [`supabase/seed.sql`](supabase/seed.sql) and do **one** of these:
   - replace `00000000-0000-0000-0000-000000000000` with your **User UID**, **or**
   - replace `you@example.com` with the email from step 4.
2. Paste it into a new **SQL Editor** query and **Run**. You should see `Seeded metrics for user …` under *Messages*. If 0002 already copied your KPIs, this adds nothing and leaves those rows as they are.

The script can be re-run. It will not overwrite a metric you already renamed or retargeted. To change a target later, edit the row in **Table Editor → metrics**. The 12-week and 16-week marks for a weekly habit are calculated from `target`, rounded up.

To add a monthly, quarterly, or yearly metric, insert a row in **metrics**. `home_cadence` is `week`, `month`, `quarter`, or `year`. `target` is the number for one of those periods. Set `weekly_pace` to true when that number should also show a day-weighted share on the weekly screen. `aggregation` is `sum` (add logs) or `latest` (a reading such as weight). `direction` is `at_least` or `at_most`.

> If you skip seeding, the app still works using the default targets and shows a reminder banner.

### 6. Fill in `.env.local`

```bash
cp .env.example .env.local
```

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Project Settings → Data API** (or **API**): *Project URL*, like `https://abcd1234.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Project Settings → API Keys**: the **anon public** key, or the newer **publishable** key (`sb_publishable_…`). **Never** use the `service_role` or secret key. |
| `NEXT_PUBLIC_OWNER_EMAIL` | The email from step 4 |
| `NEXT_PUBLIC_PERIOD_START` | First Sunday of the plan, `YYYY-MM-DD` (default `2026-11-08`). Weeks run Sunday–Saturday. A date that isn't a Sunday snaps back to the Sunday before. |
| `NEXT_PUBLIC_TIME_ZONE` | Optional. Decides which week "today" is in (default `America/Chicago`). Vercel's servers run in UTC, so set this to your zone. |

The anon or publishable key is designed to be public. It ships to the browser in every Supabase app. Your data is protected by your password plus Row Level Security in the database, not by hiding the key. `.env.local` is git-ignored anyway.

### 7. Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, enter your password, and you're in.

Other scripts: `npm run build` (production build), `npm run lint`, `npm run typecheck`.

### 8. Deploy to Vercel

1. Push this folder to a **private** GitHub repo:
   ```bash
   git remote add origin git@github.com:<you>/kpi-tracker.git
   git push -u origin main
   ```
2. At [vercel.com/new](https://vercel.com/new), **import** the repo. The framework is detected as Next.js, so leave the build settings alone.
3. Under **Environment Variables**, add the same variables as `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_OWNER_EMAIL`, `NEXT_PUBLIC_PERIOD_START`, `NEXT_PUBLIC_TIME_ZONE`).
4. Click **Deploy**. Vercel then redeploys on every push to `main`.
5. If you change an environment variable later, **redeploy**. `NEXT_PUBLIC_*` values are baked in at build time.

### 9. Install it on your phone

Open your Vercel URL (e.g. `https://kpi-tracker-xxxx.vercel.app`) on your phone and sign in once.

- **iPhone (Safari):** tap **Share** → **Add to Home Screen** → **Add**.
- **Android (Chrome):** tap **Install app** when prompted, or **⋮ menu → Install app** (or **Add to Home screen**).

It opens full screen with its own icon. Your session is remembered, so you won't need to sign in every time.

---

## How it works

- **Auth.** The login form sends `NEXT_PUBLIC_OWNER_EMAIL` plus the password you type to Supabase Auth. Session cookies are handled by `@supabase/ssr`. `proxy.ts` (Next.js 16's new name for `middleware.ts`) refreshes the session on every request and redirects anyone signed out to `/login`.
- **Security.** Every table has RLS policies `user_id = auth.uid()` for select, insert, update, and delete. Signed-out (`anon`) requests have no table access at all. Even with your URL and anon key, nobody can read or write your rows without your password.
- **Data model.**
  - `metrics`: name, unit, `home_cadence` (`week`, `month`, `quarter`, or `year`), `target` for one of those periods, `weekly_pace`, `aggregation` (`sum` or `latest`), `direction` (`at_least` or `at_most`), and `step`.
  - `metric_facts`: one row per log (`metric_id`, `occurred_on`, `amount`). Week, month, quarter, and year scores are computed from these dates. They are not stored.
  - `weekly_reviews`: the four Sunday answers for one week.
- **Quick log.** The + button inserts one fact dated today. Setting a week's total calls `set_week_totals()`, which inserts a single adjustment so the week's sum matches.
- **AI read API.** `GET /api/metrics` returns every metric, the logs, a total for the requested dates, and the Sunday reviews. Send `Authorization: Bearer <METRICS_API_KEY>`. Add `?from=YYYY-MM-DD&to=YYYY-MM-DD` for an inclusive range, or omit both for everything. The route reads with the server-only service role key and checks the bearer key first. Restart the server after changing either env var.
- **Streak.** Consecutive weeks, counting back from now, where every weekly habit hit at least 80% of its target. The current week adds to the streak once it qualifies, but an unfinished week never breaks it. Monthly, quarterly, and yearly metrics do not affect the streak.
- **PWA.** `app/manifest.ts` serves the web app manifest, and `public/sw.js` is a small service worker. It caches icons, fonts, and build assets, always fetches pages live, and shows `offline.html` when there's no connection. Supabase data is never cached. Icons are made by `scripts/generate-icons.mjs` from `scripts/icon.svg`.

## Project layout

```
app/
  (app)/            signed-in pages: dashboard, log, review, history (+ shared layout)
  login/            password-only login page and server action
  actions.ts        server actions: quick log, save week, save review, sign out
  manifest.ts       PWA manifest
  globals.css       design system, ported from the approved mockup
components/         UI pieces (rings, period bars, trend chart, forms, nav)
lib/                config, date/week math, KPI targets, stats, Supabase clients
proxy.ts            auth guard (Next.js 16 "proxy", formerly middleware)
public/             fonts, icons, service worker, offline page
supabase/
  migrations/0001_init.sql
  seed.sql
```
