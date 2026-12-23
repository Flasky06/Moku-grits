# Moku Grits: rules for working on this project

Online shop at https://mokugrits.com. Customers browse and order on WhatsApp; the owner and
staff manage products in `/admin`. React + Vite (JavaScript), Tailwind v4, Supabase, hosted
on Cloudflare. See `README.md` for setup and the folder layout.

## Guardrails

**Never**
- Change the live database, or run `schema.sql` on it.
- Print, share or commit what is in `.env.admin` or `.env.local`.
- Sign in to the live admin, Supabase or Cloudflare for the owner.
- Use the demo logins anywhere but localhost.
- Force-push, or rewrite commits that are already pushed.
- Make up prices, discounts, reviews, warranty terms or shop policies. Ask for the real ones.

**Ask first**
- Pushing or anything else that goes live. A yes covers that push only, not later ones.
- Deleting files, products or photos that you didn't create.
- Adding a package or a paid service, or anything that raises the Supabase or Cloudflare bill.
- Changing phone numbers, opening hours, delivery terms or anything else customers rely on.
- Removing a feature that customers or staff already use.

**Always**
- Look at a file before replacing or deleting it. The owner may have changed it.
- Test before saying something works, and say plainly what wasn't tested.
- Report problems you find along the way, even when they aren't part of the task.
- Keep to what was asked. Suggest extras instead of building them.

## Owner's preferences

- Messages are short and may have typos. Work out the meaning; ask only if a wrong guess
  would waste real work.
- Reply in plain, short, non-technical words. Say what changed, how to see it and what to
  do next.
- When there is a choice, recommend one option and give the reason.
- "lint" and "build" mean run them and report the result.
- "idea", "advice" or "discuss" means talk first and don't build yet.
- A screenshot usually means "change this part" or, for another shop, "ideas only".
- Give exact steps for anything the owner must do in Supabase, Cloudflare or Google.

## Commands

- `npm run dev:demo -- --port 5181`: demo shop with sample data. Use this for testing.
- `npm run dev`: uses the **live** Supabase database. Don't add, edit or delete with it.
- `npm run lint` and `npm run build`: both must be clean before a push.

## Order of work

1. For bigger features, agree the idea with the owner before building.
2. Build it and test it in demo mode, on phone and computer sizes.
3. The owner tests on localhost (UAT).
4. If the database changes, the owner runs `supabase/run-after-uat.sql`.
5. Check with a read-only request that the live database has the change.
6. Push only when the owner says so. A push to `main` goes live in a few minutes, so check
   the live site afterwards.

## Database changes

- Put every waiting change in `supabase/run-after-uat.sql`, as a numbered part, and make
  the same change in `supabase/schema.sql`.
- The owner runs them in the Supabase SQL Editor.
- Scripts must be safe to run twice and must keep existing data.
- Code that reads a new table or column breaks the live shop if it is pushed before the
  script has run.
- After a part has been run live, move it to its own `supabase/add-….sql` file.
- `schema.sql` deletes everything first. It is only for setting up a new, empty database.
- New tables need Row Level Security: everyone reads, staff and admins add, only admins
  rename or delete.

## Design

- Keep it simple and uncluttered. Don't show the same thing twice.
- No product counts in the shop, and no "Offers" button.
- Filters: price first, then product types. Brand comes before Sort by.
- Phones first: no sideways scrolling, and buttons that are easy to tap.
- Other shops are for ideas only. Never copy their design, text or pictures.
- Use plain, short wording that a shop owner understands. British spelling ("colour").

## Products

- Prices are in KES. A "was" price must be higher than the price, and must be real.
- Stock is only in stock or out of stock. There are no quantities.
- Brand, category, colour and variation must exist in Admin before a product can use them.
- Variations: the names (Storage, Length…) are in their own table. The choices and prices
  are on each product, in `products.options`.
- A product with options takes its own price from the cheapest one in stock. `mainOption`
  in `src/utils/options.js` works it out when saving; don't set it separately.
- Names saved in Admin go through `tidyName` (`src/utils/names.js`), which fixes capitals.
- The Excel import takes up to 100 products at a time and doesn't include options.

## Code

- Database calls live in `src/services`, rules in `src/utils`, page data in `src/hooks`.
- Every service must work in demo mode too (`src/data/mockStore.js`).
- `src/seo/meta.js` is also used by the build script, so it can't use `@/` imports.
- Must work in Chrome, Edge, Firefox and Safari 15.4 or newer. No regex lookbehind.
- Shop details such as phone, hours and closed dates are in `src/config/store.js`.
