# CPA Event Calendar For GRA

Production-oriented event planning calendar for the Department of Communication and Public Affairs at the Ghana Revenue Authority.

## Stack

- Next.js App Router on Vercel
- Neon Postgres with Drizzle schema and migrations
- Neon Auth-ready email/password access with CPA role mapping
- Cloudflare R2 private evidence storage with Cloudinary fallback
- Vitest for domain and integration tests

## Local Run

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

When `DATABASE_URL` is not set, the app runs against an in-memory local store for verification. Local seed accounts:

- `admin@gra.gov.gh` / `Admin@2026!`
- `staff@gra.gov.gh` / `Staff@2026!`

Production must use real Neon credentials and seeded users with hashed passwords.
This workspace is linked to the Vercel project `cpa-event-calendar-gra`; the local `.env.local` has been pulled from Vercel.

## Environment

Copy `.env.example` to `.env.local` and fill production values:

```powershell
Copy-Item .env.example .env.local
```

`DATABASE_URL` enables Neon-backed persistence. `NEON_AUTH_BASE_URL` and `NEON_AUTH_COOKIE_SECRET` switch credential checks to Neon Auth without changing the CPA login page. Cloudflare R2 variables enable private evidence uploads; Cloudinary can be configured with either `CLOUDINARY_URL` or the three-part `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` values as a fallback.

## Database

Schema is in `src/lib/db/schema.ts`; initial SQL is in `drizzle/0001_initial.sql`.

```powershell
npm run db:generate
npm run db:migrate
npm run db:seed
```

See `docs/production-setup.md` for Vercel, Neon, Cloudinary, and Cloudflare setup notes.

## Verification

```powershell
npm run lint
npm test
npm run build
```
