# Cavalese Mosque — Hisab App

Finance (hisab) app for the Cavalese mosque: income and expenses, monthly and one-time donors,
donor groups, the monthly unpaid list, and month closing. Treasurers enter data, everyone else views.

| Folder | What |
|---|---|
| `apps/api` | Node.js + Express + TypeScript API, PostgreSQL via Prisma |
| `apps/web` | React + Vite app (mobile-first) |
| `apps/landing` | Public landing page (Astro, static) |
| `deploy` | Docker Compose + Caddy for a Hetzner server |

## Run locally

Needs Node 22+ and PostgreSQL 16+.

```bash
cp .env.example .env            # then edit DATABASE_URL, JWT_SECRET, admin login
npm install
npm run db:migrate -w apps/api  # create tables
npm run db:seed -w apps/api     # default categories + first admin user
npm run dev:api                 # http://localhost:3000/api/health
```

Web app and landing page in dev (API must be running):

```bash
npm run dev:web       # http://localhost:5173/app/  (proxies /api to :3000)
npm run dev:landing   # http://localhost:4321
npm run db:demo -w apps/api   # optional: sample donors and entries (local only!)
```

Tests use a separate database (`mosque_test`, override with `TEST_DATABASE_URL`):

```bash
createdb mosque_test
npm test -w apps/api
```

## Roles

| Role | Can do |
|---|---|
| `ADMIN` | Everything, plus users, roles, categories, groups, funds, settings |
| `TREASURER` | Income/expense entries, donors, closing a month |
| `MEMBER` | View only |

Money is stored as integer cents (20.50 EUR = `2050`). Every change is written to `AuditLog`.

## Deploy

**Coolify (current setup):** see [deploy/COOLIFY.md](deploy/COOLIFY.md). Uses `docker-compose.yaml` in the repo root.

Without Coolify: see [deploy/README.md](deploy/README.md): Docker Compose (PostgreSQL + API + Caddy with automatic HTTPS)
on one Hetzner server, nightly backups.

## Open questions (assumed for now)

- Currency EUR only; UI in Bangla, English and Italian (Bangla default)
- Every logged-in member can see the full accounts
- Login with email or phone + password (no OTP yet)
- Landing page details in `apps/landing/src/content.ts` are placeholders (`TODO`)
