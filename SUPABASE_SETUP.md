# PULSE AI — Supabase setup (foundation)

This commit adds the Supabase JS client, environment-variable template, and an
RLS-protected schema for sales and inventory data.

## 1. Configure environment

Copy `.env.example` to `.env.local` and fill in the project URL and publishable
key from Supabase Project Settings → API Keys. Do not commit `.env.local`.

## 2. Create the database tables

In Supabase Dashboard → SQL Editor → New query, paste and run the contents of:

`supabase/migrations/202612290001_initial_schema.sql`

The migration creates `sales_rows` and `inventory_items`, indexes them, enables
Row Level Security, and restricts all table access to the authenticated user
whose ID matches `user_id`.

## Important current status

The existing PULSE AI interface does not yet include sign-in/sign-up. The
migration and client helper are the secure backend foundation, not a claim that
CSV uploads already sync to the cloud. Do not disable RLS or add public access
policies to make uploads work. The next implementation step is authentication,
then wiring CSV import/reset to authenticated per-user database operations.
Use fictional/sample data while testing; don't upload real customer records yet.

## Authentication (added)

The app now includes email/password sign-up and sign-in at `/login`. Workspace routes redirect unauthenticated visitors to the login page.

1. In Supabase, open **Authentication → URL Configuration**.
2. Set the Site URL to your deployed PULSE AI domain (for local development, use `http://localhost:3000` while testing locally).
3. Add your deployed domain and `http://localhost:3000` to the Redirect URLs allow-list.
4. In the project root, create `.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

5. Restart the dev server after changing environment variables. In Vercel, add the same two variables under **Project → Settings → Environment Variables**, then redeploy.
6. Visit `/login`, create an account, and confirm your email if Supabase email confirmation is enabled.

Only use the publishable key in the browser. Never expose a service-role or secret key. Authentication is now wired, but sales and inventory CSV data are not yet saved to Supabase; that is the next milestone. Keep using sample data until per-user data sync and access checks are complete.
