# Supabase PostgreSQL setup

The application authentication is implemented by the Node backend using bcrypt and JWT.
Supabase PostgreSQL is used as the hosted database; Supabase Auth is not required.

## 1. Create the database

1. Create or open a Supabase project.
2. Open **SQL Editor** and run [`schema.sql`](schema.sql).
3. Copy the PostgreSQL connection string and set it as `DATABASE_URL`.
4. Set `DB_SSL=true` and a strong `JWT_SECRET`.

For the Supabase pooler, prefer the pooler connection string shown by Supabase.
Never use a Supabase service-role or secret key as a frontend `VITE_*` variable.

## 2. Create or update the administrator

The supported options are:

### Local/CI script

Set `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`, and `JWT_SECRET`,
then run:

```bash
npm run create-admin
```

The script writes bcrypt password hashes and sets `role = 'admin'` in `public.users`.

### SQL Editor

Run [`schema.sql`](schema.sql), edit the placeholder values in
[`create-admin.sql`](create-admin.sql), and run that file. The SQL uses pgcrypto
bcrypt hashes, which are compatible with the Node backend.

Afterward, sign in at `/admin/login` using the exact email and password created
in `public.users`. `/admin/login` rejects non-admin accounts.

If login says “Invalid email or password”, verify:

- `DATABASE_URL` used by the running backend points to the same Supabase database.
- `public.users` contains the email and `role = 'admin'`.
- `is_active` is `true`.
- The password was created from the same backend database and has not been changed.
- `JWT_SECRET` is configured consistently across backend instances.

Do not add administrators to Supabase Auth only. This application authenticates
against `public.users`, not `auth.users`.

## 3. Environment

Server variables:

```env
DATABASE_URL=postgresql://...
DB_SSL=true
JWT_SECRET=<long-random-production-secret>
JWT_EXPIRES_IN=7d
PUBLIC_APP_URL=https://your-project.vercel.app
GEMINI_API_KEY=<server-only>
# or OPENROUTER_API_KEY=<server-only>
```

Only `VITE_*` variables are exposed to the browser. Keep database URLs, JWT secrets,
AI keys and storage service-role keys out of `VITE_*` variables and out of Git.

## 4. Vercel

Add `DATABASE_URL`, `DB_SSL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `PUBLIC_APP_URL`,
and one AI key to Vercel environment variables. Deploy and set `PUBLIC_APP_URL`
to the final Vercel URL. Use the same database and JWT secret for all production
functions.

## 5. Checks

```bash
npm run check-setup
npm run lint
npm run build
npm test
```
