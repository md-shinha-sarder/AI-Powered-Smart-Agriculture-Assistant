# Supabase + AI setup (Fieldwise)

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
| `profiles` | One row per account, with `role` = `user` or `admin` |
| `conversations` | A farmer's saved questions |
| `messages` | User and advisor messages inside a conversation |
| `knowledge_base` | Admin-managed reference content |

It also adds a trigger that creates a profile automatically for every new
Google/email sign-up, and row-level security so farmers only see their own data.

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
   - **Redirect URLs**: add `http://localhost:5173` (and your production URL).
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
ADMIN_EMAIL='admin@fieldwise.app' \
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

## 4. Enable the AI agent (optional)

The floating **AI agent** (bottom-right button) and the advisor use the small Node
server in `server/index.js`. Without a key they fall back to safe local guidance.
To connect a real model, add **one** of these to `.env`:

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

## Run the app

```bash
npm install
npm run dev      # frontend: http://localhost:5173
npm run server   # optional AI API: http://localhost:3001
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| Amber "tables are not created yet" banner | Run `supabase/schema.sql` (step 1). |
| Google button says "not enabled yet" | Enable the Google provider and add the redirect URL (step 2). |
| Admin login says "This account is not an administrator" | Run `npm run create-admin` or the SQL in step 3. |
| Admin panel is empty | Sign in with the admin account; the panel reads live Supabase data. |
| AI agent says "Local guidance mode" | Add `GEMINI_API_KEY` or `OPENROUTER_API_KEY` and run `npm run server`. |
| `password authentication failed` in `create-admin` | Use the **secret** key, not the publishable key. |

## What changed in the app

- Farmer sign-in uses **Supabase Auth (Google OAuth)**, with an email/password
  fallback while Google is being configured.
- Admin sign-in uses **Supabase email + password** and verifies the `admin` role.
- Conversations, messages and profile details are saved in **Supabase** instead of
  the browser. `localStorage` is only a fallback while the tables are missing.
- All hard-coded demo content (fake users, fake diagnosis history, fake statistics
  and the old preview notices) has been removed.
- The admin panel lists real profiles, can promote/demote users, and can create,
  publish and delete knowledge-base entries.
- A floating **AI agent** can answer crop questions and open pages ("open my
  profile", "start a new question", "open the admin panel").
- The Node server no longer uses SQLite; it serves the built app and the optional
  Gemini **or OpenRouter** endpoints (`/api/advice`, `/api/analyze`).
