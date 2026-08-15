# Salon CRM

A web-based CRM for Indian salons: appointments, GST billing, staff & commissions,
inventory, loyalty & offers, and WhatsApp/SMS reminders.

Built with **Next.js (App Router) + TypeScript + Tailwind CSS + Prisma + Postgres**.

## Features

| Module | What it does |
| --- | --- |
| **Dashboard** | Today's schedule, daily revenue, low-stock alerts, upcoming appointments |
| **Appointments** | Day view with quick status changes (booked → confirmed → in progress → completed), walk-in client creation, auto reminders |
| **Clients** | Profiles, visit history, invoices, loyalty points ledger, membership tiers |
| **Services** | Service catalog with durations, prices and GST rates |
| **Billing** | GST invoices (CGST/SGST split, GSTIN on the printable receipt), payment modes (UPI / cash / card / wallet), partial payments, refunds, loyalty points earned & redeemed on the bill |
| **Staff** | Team roster, login accounts, per-staff commission (percentage or fixed per bill) with a monthly commission report |
| **Inventory** | Stock levels, low-stock alerts, purchase / usage / wastage / adjustment movements |
| **Loyalty & offers** | Points (1 pt per ₹100 billed), Silver / Gold / Platinum tiers, discount offers |
| **Reminders** | WhatsApp/SMS reminders scheduled N hours before the appointment, dry-run mode, cron endpoint |
| **Settings** | Salon profile, GSTIN, WhatsApp number, system status |

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions, Turbopack)
- **Prisma 7** with the `pg` driver adapter
- **Postgres** — cloud (Neon) or local (`npx prisma dev`)
- **Auth** — JWT sessions in httpOnly cookies (`jose`) + bcrypt password hashing
- **Dates** — appointments are stored as wall-clock times (UTC-encoded) so scheduling is timezone-independent; real timestamps are shown in IST (Asia/Kolkata)

## Quick start

Prerequisites: Node.js 20+ and npm.

```bash
npm install
```

### 1. Database

**Option A — Neon (cloud, recommended):**

1. Create a free database at [neon.tech](https://neon.tech).
2. Copy the connection string (`postgresql://user:pass@ep-...neon.tech/db?sslmode=require`) into `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@EP-XXX.REGION.aws.neon.tech/neondb?sslmode=require"
```

**Option B — local Postgres** (Prisma's built-in dev server, no Docker needed):

```bash
npx prisma dev
```

Then point `DATABASE_URL` at the connection string it prints (it creates/updates the schema automatically).

### 2. Migrate, seed, and run

```bash
npm run db:migrate   # applies prisma/migrations (or `npx prisma migrate dev`)
npm run db:seed      # loads demo data for an Indian salon
npm run dev          # http://localhost:3000
```

**Default login** (created by the seed):

```
Email:    owner@yoursalon.in
Password: admin123
```

Also seeded: `reception@yoursalon.in / admin123`. Change or remove these under **Staff**.

> The seed is skipped if a salon already exists. To start fresh: `npx prisma migrate reset`.

### 3. Configure `.env`

```env
DATABASE_URL=…                # Postgres connection string
AUTH_SECRET=…                 # generate with: openssl rand -base64 32
APP_URL=http://localhost:3000 # used for the cron endpoint / links
```

## Reminders (WhatsApp / SMS)

Reminders are created automatically when an appointment is booked or confirmed,
scheduled `REMINDER_HOURS_BEFORE` (default **24**) hours before the start time.

- **No provider configured** → reminders are logged to the server console ("dry run").
- **Connect a provider** by setting the env vars below. The payload is a simple
  `POST { to, message, channel }` with a `Bearer` token, so it works with Interakt,
  AiSensy, WhatsApp Business API via Twilio, MSG91, or any gateway that fits:

```env
WHATSAPP_API_URL="https://api.provider.example/v1/messages"
WHATSAPP_API_TOKEN="..."
SMS_API_URL="..."
SMS_API_KEY="..."
```

- **Sending** happens on every app page load (idempotent — status flips to `SENT`/`FAILED`)
  and via the cron endpoint. Point any scheduler at it (Vercel Cron, cron-job.org, UptimeRobot):

```
GET {APP_URL}/api/cron/reminders?token=YOUR_CRON_TOKEN   # set CRON_TOKEN to protect it
```

## Billing & GST

- Service prices are entered exclusive of GST; GST (default 18%) is added at billing.
- Invoices show a CGST/SGST split and print as a tax invoice with the salon's GSTIN
  (set it under **Settings**).
- Loyalty: **1 point per ₹100** billed; **1 point = ₹1** when redeemed on a bill.

## Project structure

```
prisma/
  schema.prisma          # data model
  seed.ts                # demo data (Indian salon)
  migrations/            # SQL migrations (incl. 0001_init)
src/
  app/                   # routes: (app) pages, /login, /api/cron/reminders
  components/            # client components (forms, modals, tables)
  lib/
    actions/             # server actions per module
    auth.ts              # JWT sessions + login
    prisma.ts            # Prisma client (pg adapter)
    dates.ts             # wall-clock + IST helpers
    gst.ts / money.ts    # billing math, INR formatting
    reminders.ts         # reminder scheduling + delivery
```

## Deployment (Vercel)

1. Push to a git repo and import into [Vercel](https://vercel.com).
2. Add the env vars (`DATABASE_URL`, `AUTH_SECRET`, `APP_URL`, provider keys).
3. Run migrations once before deploy:
   ```bash
   npx prisma migrate deploy && npx prisma db seed
   ```
4. Optional: add a [Vercel Cron](https://vercel.com/docs/cron-jobs) hitting
   `/api/cron/reminders?token=…` to send reminders on schedule.

## Notes & decisions

- **Timezone**: appointments are stored as wall-clock UTC-encoded times; created/updated
  timestamps display in IST. This keeps scheduling correct regardless of server location.
- **Deleting**: invoices are financial records and are never hard-deleted (refund instead);
  staff are deactivated rather than removed. Appointments, clients, services and inventory
  items can be deleted.
- **Auth**: staff members with an email + password can log in. Add accounts under **Staff**.
