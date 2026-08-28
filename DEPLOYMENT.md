# Royals Resto Supabase + Vercel setup

## 1. Supabase

1. Create a Supabase project.
2. Open SQL Editor and run `supabase-schema.sql`.
3. Copy the Project URL, anon key, and service role key.
4. Keep the service role key server-only. Never expose it in browser code.

The SQL creates:

- `users`
- `menu_items`
- `bookings`
- `reviews`
- RLS enabled on all exposed public tables
- public read access for menu/reviews
- insert access for public bookings

Admin writes are protected by the Vercel API session guard. Browser clients do not receive password hashes or the service role key.

Create the first administrator manually in Supabase with your own email/login and a strong unique password. Do not commit ready-to-use admin credentials. If any old default credentials were ever used in a live database, change that password immediately and review access logs.

Example manual SQL with placeholders only:

```sql
insert into public.users (email, username, password, role)
values (
  '<owner-email>',
  '<owner-login>',
  crypt('<owner-strong-password>', gen_salt('bf', 12)),
  'admin'
);
```

Replace every placeholder before running it in Supabase SQL Editor. Never save the filled version in the repository.

## 2. Local environment

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SESSION_SECRET=
```

Use a long random value for `SESSION_SECRET`.

## 3. Vercel

In Vercel Dashboard, add the same environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SESSION_SECRET`

Optional:

- `APP_BASE_URL` for password reset links.
- `RESEND_API_KEY` and `EMAIL_FROM` for email delivery.
- `SESSION_TTL_SECONDS` to tune admin session lifetime. Default is 24 hours; accepted range is 15 minutes to 7 days.
- `ENABLE_PUBLIC_REGISTRATION=true` only if public guest account registration is intentionally enabled. It is disabled by default for production hardening.

Then deploy the project. Vercel serves `index.html` at `/` through `vercel.json`, and all server logic lives in `/api`.

## 4. GitHub live smoke secrets

The regular Quality Gate does not require live Supabase secrets. It runs local, unit, lint, build and security checks only.

To run the manual **Live Supabase Smoke Tests** workflow in GitHub Actions, add this repository secret:

- `SUPABASE_SERVICE_ROLE_KEY`: the service role key from Supabase Project Settings -> API.

Never commit the service role key, paste it into workflow files, put it in `.env.example`, or send it in chat. `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL` are configured in the workflow as the project URL.

## 5. Verification

After deployment:

1. Open `/`.
2. Log in with your manually created administrator account.
3. Add or edit a menu item in the admin panel and confirm the public menu and QR menu update.
4. Create a booking and confirm the guest panel opens only with that booking token.
5. Submit a review and confirm it remains pending until admin approval.
6. Check deployed headers in the browser or with `curl -I`.
7. Run `SUPABASE_PRODUCTION_RLS_CHECK.sql` in Supabase SQL Editor and confirm private tables are not readable by `anon` or `authenticated`.
8. Run Gitleaks, Semgrep and OWASP ZAP using `SECURITY_CHECKLIST.md`.

If old default credentials were ever used in a live database, rotate that admin password before giving the restaurant access to the admin panel.
