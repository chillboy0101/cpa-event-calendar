# CPA Event Calendar Production Setup

## Current Status

- Vercel project: `cpa-event-calendar-gra`
- Neon resource: `cpa-event-calendar-gra-db`
- Local env: `.env.local` is populated from Vercel and is ignored by Git
- Database schema: applied with `npm run db:migrate`
- Seed data: admin account and default CPA sections applied with `npm run db:seed`
- Vercel env: Neon/Postgres variables are present for Production, Preview, and Development
- Neon Auth env: not added yet; app currently uses the CPA user/session tables in Neon Postgres
- Evidence storage env: not added yet; uploads remain disabled until Cloudflare R2 or Cloudinary credentials are supplied
- Email env: not added yet; welcome and reset emails are logged locally until Resend is configured

## Neon Postgres

The app uses `DATABASE_URL` at runtime and `DATABASE_URL_UNPOOLED` for migrations when available. The Vercel Neon integration provides both values.

Useful commands:

```powershell
npm run db:migrate
npm run db:seed
```

The custom migration runner applies SQL files in `drizzle/` and records them in `cpa_schema_migrations`.

## Neon Auth

Neon Auth is optional and mounted behind the existing CPA login screen. When these variables are present, credential checks go through Neon Auth while CPA roles and permissions still come from the app `users` table:

```text
NEON_AUTH_BASE_URL=
NEON_AUTH_COOKIE_SECRET=
```

Organizations should stay disabled for this app because GRA/CPA is a single workspace, not a multi-tenant product. Admin and staff roles remain app-level roles in the CPA database tables.

## Evidence Storage

Event evidence files are private supporting files for events: approvals, memos, attendance sheets, budget documents, venue confirmations, photos, and other records. Store the file bytes outside Postgres; Postgres only stores metadata.

Cloudflare R2 is the preferred private evidence store:

```text
CLOUDFLARE_R2_ACCOUNT_ID=
CLOUDFLARE_R2_ACCESS_KEY_ID=
CLOUDFLARE_R2_SECRET_ACCESS_KEY=
CLOUDFLARE_R2_BUCKET=
```

Cloudinary remains supported as a fallback.

Cloudinary is configured by environment variables. Prefer one standard URL:

```text
CLOUDINARY_URL=cloudinary://<api-key>:<api-secret>@<cloud-name>
```

Alternatively, set all three values:

```text
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Add the same values to Vercel for Production, Preview, and Development.

```powershell
vercel env add CLOUDFLARE_R2_ACCOUNT_ID production
vercel env add CLOUDFLARE_R2_ACCESS_KEY_ID production
vercel env add CLOUDFLARE_R2_SECRET_ACCESS_KEY production
vercel env add CLOUDFLARE_R2_BUCKET production
vercel env add CLOUDINARY_URL production
vercel env add CLOUDINARY_URL preview
vercel env add CLOUDINARY_URL development
vercel env pull .env.local --yes
```

## App URL And Email

Set these after the production domain is known:

```text
APP_URL=https://<production-domain>
NEXT_PUBLIC_APP_URL=https://<production-domain>
EMAIL_FROM=
RESEND_API_KEY=
```

`APP_URL` is used in password reset and welcome emails.

## Cloudflare

Cloudflare is not required for the app runtime. Use it after deployment if GRA wants DNS, WAF, bot protection, or access policies in front of the Vercel domain.

Recommended flow:

1. Deploy the app on Vercel.
2. Add the production domain to Vercel.
3. Move DNS to Cloudflare or create the needed Cloudflare DNS records.
4. Enable WAF/security rules after the domain resolves correctly.

## CodeRabbit Review

Run CodeRabbit from a Linux shell or working WSL environment after the CLI is installed and authenticated:

```bash
coderabbit auth login --agent
coderabbit review --agent
```

On this Windows machine, the `coderabbit` command was not installed and neither `sh` nor a usable WSL environment was available, so the CodeRabbit review could not be completed here.

## Verification

Before production deployment:

```powershell
npm run lint
npm test
npm run build
```
