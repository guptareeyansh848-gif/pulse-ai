# PULSE AI — Supabase setup (foundation)

This commit adds the Supabase JS client, environment-variable template, and an
RLS-protected schema for sales and inventory data.

## 1. Configure environment

Copy `.env.example` to `.env.local` and fill in the project URL and publishable
key from Supabase Project Settings → API Keys. Do not commit `.env.local`.

## 2. Create the database tables

In Supabase Dashboard → SQL Editor → New query, paste and run both migration files in date order:

- `supabase/migrations/202612290001_initial_schema.sql`
- `supabase/migrations/202612300002_atomic_dataset_sync.sql`

The migration creates `sales_rows` and `inventory_items`, indexes them, enables
Row Level Security, and restricts all table access to the authenticated user
whose ID matches `user_id`.

## Important current status

The migrations create the tables and atomic per-user sync functions used by the app. Authenticated sales and inventory data is now loaded from and saved to Supabase, with Row Level Security enabled. When a signed-in account has an empty sales or inventory table, the app automatically saves the built-in fictional demo dataset to that empty table. This makes the demo workspace persist across refreshes and lets you verify cloud sync in Table Editor. Uploading a CSV replaces that user’s corresponding dataset. Resetting a dataset restores the demo dataset. Use fictional/sample data while testing; do not upload real customer records without the business owner’s permission.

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

Only use the publishable key in the browser. Never expose a service-role or secret key. Authentication is wired. Workspace pages currently use a client-side session guard; this is a usability gate, not a substitute for server-side authorization. Sales and inventory data (including the built-in demo data) syncs to Supabase using the signed-in user session, atomic replacement functions, and the RLS policies above. The app shows a cloud-sync status in the workspace; if it reports an error, inspect the browser console and verify that both migrations were run. If you already ran the first migration, run only the second migration now. The workspace still uses a client-side route guard; do not treat it as server-side authorization.
