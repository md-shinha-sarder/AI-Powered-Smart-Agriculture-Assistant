# Supabase + AI setup (Smart Agri Assistant)

The frontend is already wired to this project:

```
VITE_SUPABASE_URL=https://iecfounkmbpujzhdyznn.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_erudxwxXj2waYc-j1LuvIA_05hNflH-
```

Those values live in `.env` (already created). The steps below still need the
Supabase dashboard login (or a service-role key), so they cannot be done with the
public publishable key alone.

Check the current state at any time:

```bash
npm run check-setup
```

It reports the project URL, auth providers, each table, the service-role key and
the AI key, and prints the exact fix for anything that is missing.

## 1. Create the database tables (required)

1. Open the Supabase dashboard for `iecfounkmbpujzhdyznn`.
2. Go to **SQL Editor → New query**.
3. Paste the whole contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

This creates and protects:

| Table | Purpose |
| --- | --- |
| `profiles` | One row per account, with `role` = `user` or `admin` and `active` status |
| `conversations` | A farmer's saved questions |
| `messages` | User and advisor messages inside a conversation |
| `diagnoses` | Saved leaf results, confidence, symptoms and a small thumbnail |
| `knowledge_base` | Admin-managed crops, diseases and care tips |
| `ai_errors` | Counts shown on the admin dashboard (no photos stored) |

It also adds a trigger that creates a profile automatically for every new
Google/email sign-up, and row-level security so farmers only see their own data.

> If you already ran an older schema, run the whole file again. It is idempotent
> and adds the newer `diagnoses`, `ai_errors`, `active`, `crop` and `name_bn`
> columns without deleting your data.

> The app shows an amber "tables are not created yet" banner until this is done.
> The old demo accounts can be removed with
> [`supabase/cleanup-demo-data.sql`](supabase/cleanup-demo-data.sql) (run it once
> in the SQL editor). The schema itself seeds **no** sample users or rows.

## 2. Enable Google sign-in (required for farmer Google login)

1. Create a **Google OAuth 2.0 Web application** in
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials).
2. Add this **Authorized redirect URI**:
   `https://iecfounkmbpujzhdyznn.supabase.co/auth/v1/callback`
3. In Supabase: **Authentication → Providers → Google** → enable it and paste the
   Google **Client ID** and **Client Secret**.
4. In Supabase: **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:5173`
   - **Redirect URLs**: add `http://localhost:5173/dashboard`, plus
     `https://your-project.vercel.app/dashboard` after you deploy.
   - The app sends users back to `/dashboard` after Google sign-in.
5. Restart the Vite dev server (`npm run dev`).

The login screen detects this automatically. Until Google is enabled it shows a
clear notice and offers the email/password fallback.

## 3. Create the administrator account

Use **either** option (both create a confirmed email/password admin and set
`profiles.role = 'admin'`).

### Option A — one command (recommended)

Get the **secret** key from **Project Settings → API keys → secret key**, then:

```bash
SUPABASE_SERVICE_ROLE_KEY='sb_secret_...' \
ADMIN_EMAIL='admin@smartagri.app' \
ADMIN_PASSWORD='choose-a-strong-password' \
npm run create-admin
```

Or put `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`
(never commit it) and run:

```bash
npm run create-admin
```

The script creates the user if needed, confirms the email, updates the password
for an existing user, and promotes the matching `profiles` row.

### Option B — SQL editor only

1. Run `supabase/schema.sql` first.
2. Open [`supabase/create-admin.sql`](supabase/create-admin.sql).
3. Replace the email and password at the top, then run the whole file in
   **SQL Editor → New query**.

The admin then signs in through **Admin login** (email + password). The app checks
`profiles.role` before opening the admin panel.

> The script marks the admin email as confirmed, so admin login works without
> opening an email. If you also want new **farmer** email/password sign-ups to log
> in immediately during a demo, turn off **Authentication → Sign In / Up →
> Confirm email**. Google sign-in is not affected.

## 4. Enable the AI service

Leaf diagnosis needs a real model key. Without one, the Diagnose page honestly
shows **"We could not reach the AI service."** and never invents a result. The
Chat page keeps working with safe local guidance.

The local server and the Vercel functions in `api/` share `server/ai.js`. Add
**one** of these to `.env`:

```env
# Option 1 — Google Gemini
GEMINI_API_KEY=your-gemini-key
GEMINI_MODEL=gemini-2.5-flash

# Option 2 — OpenRouter (any supported model)
OPENROUTER_API_KEY=sk-or-v1-...
OPENROUTER_MODEL=google/gemini-2.0-flash-001
```

Then start the API server:

```bash
npm run server
```

The dev server proxies `/api` to `http://127.0.0.1:3001` (see `vite.config.js`).
`GET /api/health` reports `configured: true` and the active `provider` when a key
is loaded.

## 5. Deploy to Vercel

`vercel.json` is already set up: Vite build, `dist` output, a rewrite to
`/index.html` for client-side routes, and 60-second Node functions under `api/`.

1. Push the repository to GitHub and import it in Vercel.
2. Keep the detected **Vite** preset (`npm run build`, output `dist`).
3. Add environment variables for Production, Preview and Development:

   ```env
   VITE_SUPABASE_URL=https://iecfounkmbpujzhdyznn.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   GEMINI_API_KEY=...            # or OPENROUTER_API_KEY
   PUBLIC_APP_URL=https://your-project.vercel.app
   ```

4. Deploy and copy the production URL.
5. In Supabase → Authentication → URL Configuration:
   - **Site URL**: `https://your-project.vercel.app`
   - **Redirect URLs**: add `https://your-project.vercel.app/dashboard`
6. Redeploy after changing any Vercel environment variable.

Do **not** add `SUPABASE_SERVICE_ROLE_KEY` as a `VITE_*` variable. It is only for
the local `npm run create-admin` script.

## Run the app

```bash
npm install
npm run dev      # frontend: http://localhost:5173
npm run server   # AI API: http://localhost:3001
```

Production build locally:

```bash
npm run build
npm start        # serves dist + /api on http://localhost:3001
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Amber "tables are not created yet" banner | Run `supabase/schema.sql` (step 1). |
| Google button says "not enabled yet" | Enable the Google provider and add the redirect URL (step 2). |
| Admin login says "This account is not an administrator" | Run `npm run create-admin` or the SQL in step 3. |
| Admin panel is empty | Sign in with the admin account; the panel reads live Supabase data. |
| Diagnose shows "We could not reach the AI service" | Add `GEMINI_API_KEY` or `OPENROUTER_API_KEY`, restart `npm run server`, and check `GET /api/health`. |
| `password authentication failed` in `create-admin` | Use the **secret** key, not the publishable key. |
| Deep link like `/history/12` returns 404 on Vercel | Confirm `vercel.json` is committed; it rewrites every route to `index.html`. |
| Google login returns to the wrong URL | Add the deployed `/dashboard` URL to Supabase Redirect URLs. |

## What changed in the app

- The UI follows the CSE4104-7E-T11 design document: royal-blue theme, landing
  hero, centred auth cards, dashboard quick actions, two-step diagnose page,
  result and low-confidence states, guidance tabs, chat, history table, profile,
  and a dark admin sidebar.
- Every menu item is its own route under `src/pages/`, with shared header and
  footer in `src/common/`. Deep links work on Vercel through `vercel.json`.
- Farmer sign-in uses **Supabase Auth (Google OAuth)** with an email/password
  fallback and a guest mode. Guests start with an empty dashboard and nothing they
  do is saved.
- Admin sign-in uses **Supabase email + password** and verifies the `admin` role.
- New accounts start with **no** diagnoses, conversations or statistics. All old
  demo content has been removed.
- Diagnoses, conversations, messages and profile details are saved in Supabase.
  `localStorage` is only a fallback if the tables are missing.
- Admins see counts only (never photos), can activate or deactivate accounts, and
  can manage crops, diseases and care tips.
- The Node server no longer uses SQLite. It serves the built app and the Gemini
  **or** OpenRouter endpoints (`/api/advice`, `/api/analyze`); the same code is
  re-exported as Vercel functions in `api/`.
