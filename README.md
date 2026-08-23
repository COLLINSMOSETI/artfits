# Art Fits

An online clothing store: a blue-themed storefront plus an admin panel to
upload and delete products. Built with Node.js, Express, and a lightweight
file-based database.

## What's included

- **Storefront** (`/`) — product grid, category filter, search, cart, checkout
- **Admin panel** (`/admin.html`) — password-protected: add products (with
  image upload), delete products, view incoming orders
- **Backend API** — Express server with routes for products and orders
- **Database** — `data/db.json`, managed through `lowdb`. It behaves like a
  simple document database and is easy to swap for MySQL/Postgres later if
  you outgrow it.

## Running it locally

You need [Node.js](https://nodejs.org) 18+ installed.

```bash
cd artfits
npm install
cp .env.example .env
npm start
```

Then open:
- Storefront: http://localhost:3000
- Admin panel: http://localhost:3000/admin.html

**Default admin password:** `artfits123` (set in `.env` — change this before
you show the site to anyone else, see below).

## Changing the admin password

Open `.env` (create it from `.env.example` if you haven't) and edit:

```
ADMIN_PASSWORD=your-new-password
JWT_SECRET=some-long-random-string
```

Restart the server (`npm start`) after changing it.

## Adding / deleting products

1. Go to `/admin.html` and sign in.
2. Use the **Add a new product** form on the left: name, category, price,
   stock, description, and an optional image. Click **Upload product**.
3. Products appear instantly on the storefront and in the list on the right
   of the admin panel.
4. Click **Delete** next to any product to remove it (and its image).

## Viewing orders

When a customer checks out, the order (name, phone, address, items, total)
is saved. See it under the **Orders** tab in the admin panel. There's no
payment gateway wired up yet — orders default to "pay on delivery" — see
"Next steps" below for adding M-Pesa or card payments.

## Project structure

```
artfits/
├── backend/              # Express API and server-side files
│   ├── server.js         # Express app entry point
│   ├── db.js             # database setup (lowdb, file-based)
│   ├── auth.js           # admin login + token check
│   ├── routes/           # product and order API routes
│   ├── data/             # database files
│   └── uploads/          # uploaded product images
└── frontend/             # storefront and admin HTML/CSS/JS
  ├── index.html        # storefront
  ├── admin.html        # admin panel
  ├── css/
  └── js/
```

## Deploying it online

This app is a normal Node.js app, so it works on any host that runs Node:
**Render**, **Railway**, **Fly.io**, or a VPS. General steps for something
like Render or Railway:

1. Push this folder to a GitHub repository.
2. Create a new "Web Service" and point it at the repo.
3. Set the start command to `npm start` and build command to `npm install`.
4. Add environment variables `ADMIN_PASSWORD` and `JWT_SECRET` in the
   host's dashboard (don't commit your real `.env` file).
5. Set `FRONTEND_URL` on Render to your Vercel domain(s), separated by commas
  with no trailing slash. Both the local and deployed frontends use
  `https://artfits.onrender.com` as their API origin, so they share one catalog.
6. Note: `data/db.json` and `uploads/` are stored on disk. Cheap hosting
   tiers often use ephemeral disks that reset on redeploy — if that happens,
   look at the host's "persistent disk / volume" option, or migrate to a
   proper hosted database (see below) once you're getting real traffic.

## Natural next steps

- **Real payments** — plug in M-Pesa Daraja API or Stripe/Paystack in
  `routes/orders.js` at the point an order is created.
- **Bigger database** — swap `lowdb` for Postgres/MySQL (e.g. via Prisma)
  if your catalog or order volume grows; the API shape stays the same.
- **Multiple admin accounts** — currently there's one shared password; add
  a `users` collection if you want per-staff logins.
- **Product variants** — sizes/colors per product, if you need them.
"# artfits" 
