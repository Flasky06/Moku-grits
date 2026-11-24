# Moku Grits

Retail storefront and admin dashboard. React + Vite (JavaScript), Tailwind CSS v4, React Router, Lucide icons, Supabase (Postgres, Auth, Storage), hosted on Cloudflare Pages.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional — without Supabase keys the app uses mock data
npm run dev
```

## Scripts

| Command           | Description                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Start the dev server           |
| `npm run build`   | Production build into `dist/`  |
| `npm run preview` | Serve the production build     |
| `npm run lint`    | Lint with oxlint               |

## Project structure

```
src/
  components/   Reusable UI components (components/ui for primitives)
  config/       Environment config (env.js)
  context/      React Context providers (only for truly shared state)
  data/         Mock data used until Supabase is configured
  hooks/        Custom hooks
  layouts/      Store and admin layouts
  lib/          Third-party clients (Supabase)
  pages/        Route pages (store/, admin/)
  services/     Data access layer — all database calls live here
  utils/        Pure helpers (formatting, etc.)
```

Components never call Supabase directly; they go through `src/services`. When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not set, services use an editable demo catalogue (`src/data/mockStore.js`, seeded from `mockData.js`) saved in the browser, and the admin runs in demo mode.

## Logo

The original logo files are in `brand-source/` (not published). The website uses the processed versions in `public/brand/`: trimmed, transparent background, and compressed:

| File | Used for |
| ---- | -------- |
| `logo.png` | Header and admin |
| `logo-white.png` | Dark footer (white lettering) |
| `logo-stacked.png` | Admin sign-in page |
| `logo-mark.png` | Browser tab and phone home-screen icon |

To swap the logo, replace these files with the same names. Brand colours (deep teal `#0e4b5c`, orange `#f28322`) come from the logo and live in `src/index.css`.

## Admin dashboard

Open `/admin` and sign in with a **username and password**. Two roles:

| Role  | Can do |
| ----- | ------ |
| Admin | Everything: products (incl. delete), categories, and team accounts |
| Staff | Add and edit products |

The admin creates every account on the **Team** page (name, username, password, role), can reset anyone's password, switch accounts off, or delete them. There is no self sign-up. Without Supabase, the demo accounts are `admin` / `admin1234` and `staff` / `staff1234`.

## Supabase setup

1. Create a Supabase project and copy the **Project URL** and **anon public key** into `.env.local`.
2. In the SQL Editor, paste and run [`supabase/schema.sql`](supabase/schema.sql) once, on the empty project. It creates the tables, Row Level Security, the `product-images` bucket and the client's categories.
3. Create the first admin: at the bottom of `schema.sql` (step 6), put your username and password into the `create_first_admin(...)` line and run just that line.
4. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**. Accounts are only created from Admin → Team.
5. Restart `npm run dev` and sign in at `/admin/login`.

Usernames are stored in Supabase as internal addresses like `jane@users.mokugrits.local` (never emailed). The domain must match in `schema.sql` and `src/services/authService.js`.

Customers can read categories and **active** products only. Everything else is enforced in the database by RLS, not just in the UI.

## Deployment (Cloudflare Pages)

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: the `VITE_*` values from `.env.example`
- `public/_redirects` routes all paths to `index.html` for client-side routing.

The Supabase **service-role key must never** be added to the frontend. Protected writes rely on Row Level Security policies.
