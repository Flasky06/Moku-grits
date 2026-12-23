# Moku Grits

Online shop and admin dashboard for **Moku Grits — Phones • Gadgets • Accessories**, Luthuli Street, Nairobi. Customers browse the catalogue and order on WhatsApp; the team manages products from the admin.

**Stack:** React + Vite (JavaScript), Tailwind CSS v4, React Router, Lucide icons, Supabase (Postgres, Auth, Storage). Hosted on Cloudflare Workers at [mokugrits.com](https://mokugrits.com).

## Store details

| | |
| --- | --- |
| WhatsApp (orders & enquiries) | 0790 050 810 |
| Calls | 0790 050 810 |
| Email | mokugrits@gmail.com |
| Address | Luthuli Street, Nairobi |

These, the opening hours and the selling points above the footer are set in [`src/config/store.js`](src/config/store.js). The WhatsApp number that orders go to can also be overridden with `VITE_WHATSAPP_NUMBER` (digits only, e.g. `254790050810`).

> Opening hours are still placeholders (Mon–Fri 8:00–18:00, Sat 9:00–16:00, Sun closed). Update them in `store.js`.

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and publishable key
npm run dev
```

## Scripts

| Command            | Description |
| ------------------ | ----------- |
| `npm run dev`      | Dev server using the Supabase project in `.env.local` |
| `npm run dev:demo` | Dev server with demo data and demo accounts (ignores Supabase keys) |
| `npm run build`    | Production build into `dist/` |
| `npm run preview`  | Serve the production build |
| `npm run lint`     | Lint with oxlint |

### Demo mode

`npm run dev:demo` (or `npm run dev` with no Supabase keys) runs the whole site on a sample catalogue saved in your browser — handy for trying changes without touching real data. Demo accounts: `admin` / `admin1234` and `staff` / `staff1234`. The admin dashboard has a **Reset demo data** button.

## Admin

**Sign in:** `/admin/login` (e.g. `https://<your-site>/admin/login`) with a username and password.

| Account | Role |
| ------- | ---- |
| `mokuna` | Admin (owner) |

Passwords are **not** stored in this repository. The admin sets and resets passwords from the admin dashboard.

| Role  | Can do |
| ----- | ------ |
| Admin | Everything: products (including delete), categories and team accounts |
| Staff | Add and edit products, import from Excel, add categories, brands and colours (no renaming or deleting) |

**Team accounts:** Admin → **Team** → *Create an account* (name, username, password, role). The login details are shown once so you can pass them on. From the same page the admin can change a role, reset a password (**Password** button — also for your own account), switch an account off, or delete it. There is no self sign-up.

**Locked out of the admin account?** In Supabase → SQL Editor, run (with a new password):

```sql
update auth.users
set encrypted_password = extensions.crypt('your-new-password', extensions.gen_salt('bf'))
where email = 'mokuna@users.mokugrits.local';
```

### Managing the shop

- **Products** — name, brand, category, description, price, optional *was price* for discounts, in stock / out of stock, Active or Draft, Featured, a main photo, up to 7 extra photos and an optional TikTok / YouTube / Instagram / Facebook video link.
- **Import from Excel** (Products → Import) — download the template, fill in up to 100 products and upload it. Brands, categories and colours must already exist. Everything is checked before saving, and products arrive as drafts at the end of the shop. Then use **Needs photo** to add photos, and tick drafts to make several active at once.
- **Product details** (all optional):
  - **Key features** — up to 6 short points, one per line, shown beside the price. Text before a colon shows in bold (e.g. *Battery: Up to 18 hours*).
  - **Description** with light formatting: `## Heading`, `- bullet point`, `**bold**`. Put key features as bullets. Use *Preview* to check it.
  - **Specifications** — name / value rows (e.g. *Battery* / *Up to 18 hours*), shown as a table.
  - **Colours** — customers pick one and it's added to their WhatsApp order message.
- **Colours** — the list the product form ticks from (Admin → Colours, admins only). A product can have one or several (e.g. a charger in Black, White and Blue); the customer picks one and it's added to the WhatsApp order. Deleting a colour removes it from its products.
- **Brands** — the list the product form picks from (Admin → Brands, admins only). Renaming a brand updates all its products; a brand still in use can't be deleted.
- **Categories** — two levels: groups (e.g. *Mobile Accessories*) and subcategories (e.g. *Power Banks*). Subcategories with no products are hidden from the shop menu.
- **Stock** is a simple in stock / out of stock switch; most stock is sourced on demand, so there are no quantities.

> The client's category list was cut off after *Smart Devices & Wearables → Smartwatches*. Add the remaining categories in Admin → Categories.

## Supabase setup

1. Create a Supabase project. Copy the **Project URL** and the **publishable key** (Project Settings → API Keys) into `.env.local`.
2. In the **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql). It creates the tables, table permissions, Row Level Security, the `product-images` storage bucket and the client's categories and brands, and starter colours.
   **Warning:** its first step deletes any earlier Moku Grits tables, their products, categories, brands and colours, and all team logins, so the database starts clean. Uploaded photos stay in Storage.
3. Create the first admin: copy the `create_first_admin(...)` line from the bottom of `schema.sql`, put in the username and password, and run just that line.
4. In **Authentication → Sign In / Providers**, turn off **Allow new users to sign up**.
5. Restart `npm run dev` and sign in at `/admin/login`.

Usernames are stored in Supabase as internal addresses like `mokuna@users.mokugrits.local` (never emailed). The domain must match in `schema.sql` and `src/services/authService.js`.

**Security:** customers can only read categories, brands, colours and **active** products. Drafts, all changes and image uploads require a team account, and this is enforced in the database (RLS), not just the UI. Only the publishable key belongs in the website — never the secret / service-role key.

## Deployment

Live at **https://mokugrits.com** on Cloudflare Workers (static assets, free plan). The domain is registered with Cloudflare, and the GitHub repo is connected under **Workers & Pages → moku-grits**, so **every push to `main` builds and deploys automatically**.

- **Build:** `npm run build`. **Deploy:** `npx wrangler deploy`, which reads [`wrangler.jsonc`](wrangler.jsonc). That file publishes `dist/`, sends unknown paths to the app (so `/products/…` and `/admin` work on refresh), and keeps the site off `*.workers.dev` and preview addresses.
- **Build variables:** **moku-grits → Settings → Builds → Variables and secrets**, with the same `VITE_*` values as `.env.local`: Supabase URL and publishable key, bucket, store name, WhatsApp number, currency. They're built into the site, so after changing one, redeploy (**Deployments → ⋯ → Retry**) or push. Runtime "Variables and secrets" are not used.
- **Domains:** `mokugrits.com` is a custom domain on the Worker. `www` has a proxied placeholder A record (`192.0.2.1`) plus the redirect rule **Redirect from WWW to root** (`https://www.mokugrits.com/*` → `https://mokugrits.com/${1}`, 301). **Always Use HTTPS** is on.
- **Other files Cloudflare uses:** [`public/_headers`](public/_headers) (caching and security headers) and [`.node-version`](.node-version) (Node 22 for the build). Don't add a `public/_redirects` SPA rule: Workers rejects `/* /index.html 200` as an infinite loop, and `wrangler.jsonc` already handles it.

## Project structure

```
src/
  components/   UI components (admin/, layout/, product/, ui/)
  config/       env.js (environment) and store.js (store details)
  context/      Auth context (signed-in user and role)
  data/         Demo catalogue and demo accounts
  hooks/        Data hooks (useCatalogue, useAsync, …)
  layouts/      Store and admin layouts
  lib/          Supabase client
  pages/        Route pages (store/, admin/)
  services/     Data access — every database call lives here
  utils/        Pure helpers (prices, categories, WhatsApp links, video links, …)
supabase/       schema.sql (the whole database setup), run-after-uat.sql (changes waiting to go live)
brand-source/   Original logo files (not published)
public/brand/   Logo files used by the site
```

Components never call Supabase directly; they go through `src/services`, which fall back to the demo catalogue when Supabase isn't configured.

## Logo and colours

The website uses the processed logo files in `public/brand/` (trimmed, transparent, compressed), made from the originals in `brand-source/`:

| File | Used for |
| ---- | -------- |
| `logo.png` | Header and admin |
| `logo-white.png` | Dark footer (white lettering) |
| `logo-stacked.png` | Admin sign-in page |
| `logo-mark.png` | Browser tab and phone home-screen icon |

To swap the logo, replace these files using the same names. The colours come from the logo — teal `#0d6b7d` (main; a brighter version of the lettering colour `#0e4b5c`), orange `#f28322` (accent) and the mark's teal, blue and magenta — and headings use *Chakra Petch* to echo the lettering. They're defined in [`src/index.css`](src/index.css).
