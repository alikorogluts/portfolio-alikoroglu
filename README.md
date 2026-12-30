# Ali Köroğlu Portfolio & CMS

[![Portfolio checks](https://github.com/alikorogluts/portfolio-alikoroglu/actions/workflows/checks.yml/badge.svg)](https://github.com/alikorogluts/portfolio-alikoroglu/actions/workflows/checks.yml)

A bilingual portfolio and content management system built with Next.js, TypeScript, PostgreSQL and Prisma. The assistant answers questions using published portfolio data and turns consented inquiries into leads. Four admin roles separate publishing, customer communication and account management.

[Live portfolio](https://alikoroglu.vercel.app) · [Access matrix](#admin-access) · [Tests](#tests) · [Local setup](#getting-started)

For the separate portfolio assistant dataset, see [dataset preparation](data/portfolio-assistant/README.md). Run `pnpm assistant:validate` to check the examples without regenerating them.

## Live Demo / Links

- Live Demo: https://alikoroglu.vercel.app
- GitHub: https://github.com/alikorogluts/portfolio-alikoroglu
- LinkedIn: https://linkedin.com/in/alikorogluts

## Preview

These screenshots show an earlier dashboard layout. The current navigation and actions depend on the signed-in role.

| Public Portfolio | Admin Dashboard |
| --- | --- |
| ![Public Portfolio](docs/screenshots/public-portfolio.png) | ![Admin Dashboard](docs/screenshots/admin-dashboard.png) |

| Media Library | Security Page |
| --- | --- |
| ![Media Library](docs/screenshots/media-library.png) | ![Security Page](docs/screenshots/security-page.png) |

## Key Features

### Public Website

- Dynamic portfolio content loaded from PostgreSQL through a data access layer
- Hero section with editable headline, animated words, CTAs, and visual assets
- Projects section
- Experience section
- Skills section
- Highlights section
- Contact form with message persistence
- Maintenance mode
- OpenGraph/social sharing image support
- Analytics settings support
- Responsive design

### Admin Panel

- Dashboard
- Profile management
- Hero management
- Project CRUD
- Experience CRUD
- Skills CRUD
- Highlights CRUD
- Messages/contact management
- Site settings
- Media Library
- Audit logs
- Security settings

### Security

- Admin authentication
- HttpOnly cookie sessions
- Password hashing with bcrypt
- Two-Factor Authentication with TOTP
- Backup codes
- Session revocation
- Logout from all devices
- Password change
- Email change
- Audit logging
- Protected admin routes

### Media Library

- Image upload
- PDF upload
- Local media storage under `public/uploads`
- Media picker
- URL auto-fill for CMS fields

## Tech Stack

### Frontend

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS

### Backend

- Next.js App Router
- Server Actions
- Route Handlers

### Database

- PostgreSQL
- Prisma ORM

### Auth & Security

- JWT
- HttpOnly cookies
- bcrypt
- TOTP 2FA

### Deployment

- Vercel

## System Architecture

```text
Browser
  v
Next.js App Router
  v
Server Actions / API Routes
  v
Prisma ORM
  v
PostgreSQL
```

Public portfolio content is read from the database through `lib/portfolio-data.ts`. If database content is missing or temporarily unavailable, the public website falls back to static data from `components/landing/portfolio-data.ts`, keeping the portfolio renderable while CMS data is incomplete.

## Database Models

Important Prisma models include:

- `AdminUser`
- `AdminSession`
- `AdminLoginLog`
- `AdminAuditLog`
- `AdminBackupCode`
- `AdminMediaAsset`
- `PortfolioProfile`
- `PortfolioHero`
- `PortfolioProject`
- `PortfolioExperience`
- `PortfolioSkillGroup`
- `PortfolioHighlight`
- `SiteSettings`
- `ContactMessage`

## Dashboard and assistant

The admin area opens in English. Choose **Türkçe** on the login screen or dashboard header to switch all admin pages. A one-year preference cookie is scoped to `/admin`. Changing the language leaves published CMS content untouched. Public chat opens in English and follows the visitor’s language, including Turkish follow-ups.

- **Assistant & leads** shows 7, 30 and 90-day charts for messages, Gemini request reservations, tokens reported by the provider, model errors and cache hits. Days follow Pacific time. Missing history shows as zero. Cleanup retains daily totals for 90 days and network rate-limit counters for seven days. Public reply payloads omit provider diagnostics, usage and quota counters.
- **Activity log** lists admin sign-ins by account, Istanbul time and outcome, including two-factor challenges and failures. Only admins and owners can view these events. No visitor chat transcript is collected.
- **Assistant settings → Edit built-in questions** lets owners find a question and create or reopen its exact-match override. Select an action, test the match and save. Remove the override and save to restore automatic routing. Saving checks the settings revision to prevent stale updates and invalidates prior cached replies.

### Reviewing leads and improving answers

| Where | What to do |
| --- | --- |
| Assistant & leads | Filter consented leads by type and status. Move a lead from New to In discussion, Agreed or Declined. Admins and owners can update the status. Stale versions are rejected and each transition is audited. |
| Usage history | Switch between 7, 30 and 90 days. Review visitor networks, project views, model errors, cache hits and missed topics. Click **Add rule** to prepare a suggested phrase for review. Nothing is published until the owner saves it. |
| Assistant settings → Test assistant | As an owner, try a sample or enter a conversation using the saved policy. **Bypass cache** requests a fresh response for eligible questions. Live tests consume normal quotas. Only authenticated owners receive diagnostics. |
| Assistant settings → Rule history | Inspect the previous policy for the last 30 changes and restore it as a new revision. Quotas and private replies are preserved. Older audit entries without snapshots cannot be restored. |

The reference checks look for expected words in actual Gemini replies. Compare the answer to the published project or work history before judging factual accuracy. A match is a relevance signal only. Cached, filtered and local replies are excluded from the Gemini sample score.

**Measurement.** Enable analytics in Site settings to collect visitor and project statistics, topic counts and conversions. Do Not Track and Global Privacy Control are respected. A project must be at least 15% visible for one second. Counts are deduplicated per network, project and Pacific calendar day. Shared networks may undercount. Unanswered messages are reduced to predefined topics and causes. No raw question is saved. A pseudonymous session marker lasts 30 days. Conversion is the share of measured chat sessions started in the last 30 days that led to a consented hiring or collaboration request. Deleted requests, private turns and owner previews are excluded. There is no historical backfill.

**Storage test.** With a configured PostgreSQL test database, run `node --env-file=.env --import tsx scripts/verify-rule-storage.mjs`. It checks writes, readback, stale revision rejection and restoration inside a rollback-only transaction. The normal build and CI do not run this integration test.

## Admin access

The dashboard adapts to the signed-in user. Editors and viewers see project counts and content shortcuts. Only administrators and owners receive contact data, lead summaries and security activity.

| Capability | Viewer | Editor | Admin | Owner |
| --- | :---: | :---: | :---: | :---: |
| View draft and published projects | ✓ | ✓ | ✓ | ✓ |
| Manage own password, email, sessions and 2FA | ✓ | ✓ | ✓ | ✓ |
| Create, edit and publish portfolio content | — | ✓ | ✓ | ✓ |
| Upload media | — | ✓ | ✓ | ✓ |
| Delete content or media | — | — | ✓ | ✓ |
| Manage messages, leads and usage reports | — | — | ✓ | ✓ |
| Review GitHub imports, site settings and audit logs | — | — | ✓ | ✓ |
| Configure assistant rules, quotas and private replies | — | — | — | ✓ |
| Create, suspend and change roles of non-owner accounts | — | — | — | ✓ |

### Managing a team

Provision the first active `OWNER` in the database. The seed script leaves credentials and existing roles untouched. Sign in at `/admin/login` and open **Ekip ve yetkiler** at `/admin/team`. New accounts default to Viewer in the form. Share the initial password through a secure channel and ask the member to change it at `/admin/security`. The dashboard does not email credentials.

Role and status changes revoke the affected account’s sessions and record an audit entry in the same transaction. Stale submissions are rejected. Ownership changes and self-demotion are unavailable through the team form.

[Permission policy](lib/admin-access.ts) defines the grants and navigation. [Session checks](lib/auth.ts) load the current database role for protected requests. Pages and server actions check permissions before accessing protected data. The upload handler returns HTTP 401 for missing sessions and 403 for insufficient access.

### Assistant controls

Owners can use `/admin/assistant/settings` to test a phrase without calling Gemini. Route it to a reviewed portfolio question, a saved response, a hiring conversation or a blocked topic. Privacy checks and the blocklist take priority over configurable matches. Exact matches take precedence over phrase rules.

The same page controls Turkish and English greetings, the welcome bubble, response style, cache duration and request limits. Saving creates a new settings revision. The usage dashboard at `/admin/assistant` separates provider calls, cache hits, local responses and delivery failures.

## Tests

After installing dependencies, run the checks from the repository root.

| Command | Coverage |
| --- | --- |
| `pnpm test` | Access control, assistant policy, bilingual routing and project intake |
| `pnpm test:access` | Role matrix, session validity, direct mutations, upload access, owner protection, conflict detection and session revocation |
| `pnpm exec tsc --noEmit` | Type checking |

The [access tests](scripts/admin-access.test.mjs) run the application’s actual authorization and server action code with synthetic sessions and in-memory database substitutes. They do not modify real accounts or require production secrets. [GitHub Actions](.github/workflows/checks.yml) runs type checks and tests on pushes and pull requests targeting main.

## Admin Routes

- `/admin`
- `/admin/login`
- `/admin/profile`
- `/admin/hero`
- `/admin/projects`
- `/admin/projects/github`
- `/admin/team`
- `/admin/assistant`
- `/admin/assistant/settings`
- `/admin/experience`
- `/admin/skills`
- `/admin/highlights`
- `/admin/messages`
- `/admin/media`
- `/admin/security`
- `/admin/audit-logs`
- `/admin/settings`

## Repository Structure

```text
app/
  admin/                Admin dashboard, CMS pages, security pages, and actions
  api/                  Contact, authentication, 2FA, and media upload route handlers
  page.tsx              Public portfolio entry point
components/
  landing/              Public portfolio sections and fallback content
  ui/                   Shared UI primitives
lib/
  auth.ts               Admin authentication and session helpers
  portfolio-data.ts     Public portfolio data access and fallback logic
  prisma.ts             Prisma client utilities
  two-factor.ts         TOTP and backup code helpers
prisma/
  schema.prisma         Database schema
  migrations/           Prisma migrations
  seed.ts               Seed script for portfolio CMS content
public/
  uploads/              Local uploaded media files
docs/
  screenshots/          README preview screenshots
```

## Environment Variables

Create a local `.env` file from `.env.example` and set the required values. Do not commit real secrets.

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
AUTH_SECRET="replace-with-a-long-random-secret"
TWO_FACTOR_ENCRYPTION_KEY="replace-with-32-byte-base64-key"
NEXT_PUBLIC_SITE_URL="https://alikoroglu.vercel.app"
NEXT_PUBLIC_UMAMI_SCRIPT_URL="https://analytics.example.com/script.js"
```

`NEXT_PUBLIC_UMAMI_SCRIPT_URL` is optional and should only be set when Umami analytics is used.

## Getting Started

Use Node.js 22.12 or later and pnpm 10.28.0. Configure a separate PostgreSQL development database before the install step, which runs Prisma Client generation.

Install dependencies:

```bash
pnpm install --frozen-lockfile
```

Generate Prisma Client:

```bash
pnpm prisma generate
```

Apply existing migrations:

```bash
pnpm prisma migrate deploy
```

For local development, create and apply development migrations with:

```bash
pnpm prisma migrate dev
```

Start the development server:

```bash
pnpm dev
```

Open:

```text
http://localhost:3000
```

Optional seed command:

```bash
pnpm db:seed
```

### Portfolio Assistant

The assistant uses only selected **public portfolio facts** from the CMS. Gemini is the default; the original MacBook-local model remains available in development. No model has source-code or administrative tools.

**Set up on a test database first** (the migration is additive):

```bash
pnpm exec prisma migrate deploy
pnpm db:generate
```

Use an API key from [Google AI Studio](https://aistudio.google.com/api-keys) with free-tier eligibility and billing disabled. Check actual project limits at [rate limits](https://aistudio.google.com/rate-limit); the consumer AI subscription is not the API plan.

Set the following in the same untracked `.env` or in the server environment:

```dotenv
ASSISTANT_ENABLED=true
ASSISTANT_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
ASSISTANT_DAILY_LIMIT=15
ASSISTANT_SIGNING_SECRET=replace_with_a_random_secret_at_least_24_characters
```

Run `pnpm dev` and open http://localhost:3000. Set `ASSISTANT_ENABLED=false` to disable the assistant. Without an explicit flag, production activation depends on the Vercel environment, database and signing secret.

- Application-wide Gemini requests: at most 15/day by default (configurable 1–100), 3/minute, 6/day per visitor network. Daily counters reset at midnight Pacific time, as Google quotas do. Counts are atomic PostgreSQL reservations before requests, fail closed if the database is unavailable, and do not retry paid/failed calls. Other apps using the same Google project can consume its quota separately; these are not Google billing guarantees.
- Inputs: at most 400 characters. Context: at most 6,000 characters; model output: at most 256 tokens. Public professional questions only. Policy and response checks are defense in depth, not a guarantee that a generative model can never produce an unwanted answer.
- Personal information, credentials, prompt injection and code requests are rejected or redirected. Only matching reviewed question templates and filtered portfolio facts go to Gemini; no contact details or private access codes are intentionally sent.
- Consent-based contact requests: visitors can end a chat and submit their name, email and optional note. The server derives rough topic and observed-language tone labels using rules, without extra LLM calls. No raw chat transcript is stored. Signed turn claims expire after 30 minutes. Leads are visible to OWNER/ADMIN only at `/admin/assistant`; delete individually, or expired leads are purged on a subsequent submission or scheduled cleanup after 30 days. Assistant lead records omit raw IP addresses.
- Optional private replies: set `ASSISTANT_PRIVATE_CODE_HASH` to the SHA-256 hash of a high-entropy, at least 16-character secret and `ASSISTANT_PRIVATE_REPLIES_JSON` to a server-side JSON array of at least two distinct approved strings (maximum 500 characters each). An exact `private: <secret>` request uses a separate rate-limited local code path, never Gemini or lead capture. Messages are randomly selected without repeating the previous response in the current open chat session. Do not use a person's name alone as the secret or place real codes/messages in this repository. Leave both variables unset to disable the feature.
- For the original local model, set `ASSISTANT_PROVIDER=local` (development only), start the Python FastAPI service as documented in `services/local-llm/README.md`, and use `pnpm dev`.

## Production Build

Build the application:

```bash
pnpm build
```

Start the production server:

```bash
pnpm start
```

The build script runs `prisma generate` before `next build`, ensuring Prisma Client is generated during production builds.

## Deployment Notes

- Vercel deployment is supported.
- `DATABASE_URL`, `AUTH_SECRET`, and `TWO_FACTOR_ENCRYPTION_KEY` must be configured in Vercel environment variables.
- `NEXT_PUBLIC_SITE_URL` should be set to the production domain, for example `https://alikoroglu.vercel.app`.
- Vercel Web Analytics must be enabled from Vercel Dashboard > project > Analytics.
- Vercel Speed Insights must be enabled from Vercel Dashboard > project > Speed Insights.
- After deployment, production visits will appear in the Vercel dashboard as data is collected.
- Real Vercel dashboard analytics data should not be expected from localhost development sessions.
- For Supabase on Vercel serverless, use the Supabase transaction pooler in `DATABASE_URL` and keep the client-side pool small. `lib/prisma.ts` caches both `PrismaClient` and the `pg` pool globally, with `pg.Pool` limited to one connection per warm function instance.
- Supabase transaction pooler URL example:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:6543/DATABASE?schema=public&pgbouncer=true&connection_limit=1&pool_timeout=20"
```

- Local `/public/uploads` storage is not persistent on Vercel serverless deployments.
- Future recommended improvement: move uploaded media to Supabase Storage or an S3-compatible object storage provider.

## Security Notes

- Passwords are hashed before storage.
- Admin session tokens are stored as hashes in the database.
- TOTP secrets should be encrypted at rest with `TWO_FACTOR_ENCRYPTION_KEY`.
- Admin routes are protected by middleware and server-side session checks.
- Audit logs track sensitive actions such as login, logout, password changes, email changes, 2FA events, content changes, media uploads, and session revocation.

## Roadmap

- Supabase Storage / S3 media storage
- SEO hardening
- Sitemap and `robots.txt`
- Blog module

## Operations

### GitHub project review and owner alerts

Open **Projects → Import from GitHub** as an owner or admin. The page fetches up to 100 recently pushed public owner repositories and excludes archived projects, disabled repositories, forks and the profile repository. It requires no access token. Choose the existing CMS record manually for renamed projects. Review each value and the GitHub link, then confirm. A new record starts unpublished. Existing published projects change immediately on confirmation. The transaction checks the record version and writes the before/after values to the audit log. No background publication or removal occurs.

Run `node scripts/prepare-env.mjs` to add missing settings to .env. For an existing split setup, `node scripts/prepare-env.mjs --merge-local` moves non-overlapping .env.local settings into .env and keeps a private backup outside the repository. Set PORTFOLIO_GITHUB_OWNER and NEXT_PUBLIC_SITE_URL in the server environment. To enable Resend, configure RESEND_API_KEY, OWNER_EMAIL_FROM (verified sender), OWNER_EMAIL_TO and OWNER_EMAIL_ENABLED=true. New contact messages and opted-in assistant leads send separate notifications. Password and account email changes also send alerts. Operational alerts for assistant failures, quota rejection, contact storage failures and GitHub lookup failures are deduplicated per event per UTC hour. Delivery is best effort. Check provider logs on failure. No external uptime monitoring is included.

Model questions come from reviewed templates, public topic matching and owner-defined routing rules. Unknown input is handled locally. Run `pnpm assistant:policy:smoke` after changing routing logic. Never seed an existing production CMS to refresh projects.

### Assistant operations

Apply migrations before switching traffic. Run `node scripts/prepare-env.mjs` from the repository root, verify the target database, then run `pnpm exec prisma migrate deploy` and `pnpm db:generate`. Copy the generated CRON_SECRET into the production environment. Do not commit server configuration.

- The chat widget uses the browser language for the initial greeting and automatically detects Turkish or English questions. Closing the widget clears private turns from browser memory while keeping regular conversation history. Reviewed follow-ups use the last applicable signed topic among four recent turns. Reset clears this context. The browser keeps chat text in memory only.
- The database caches safe public answers for one hour by default (configurable from 0 to 1,440 minutes) per canonical question, public context, language, provider, model and settings revision. Hits still count against abuse limits. A miss reserves quota before calling Gemini.
- Owners manage additional blocked phrases, request limits and encrypted replies at /admin/assistant/settings. Limits cannot exceed the environment ceiling for daily requests. Preserve the encryption key. Clearing replies restores server defaults. Contact forms use body limits, spam checks, hidden fields and per-network quotas. Outside Vercel, traffic shares one visitor bucket.
- /admin/assistant shows the last complete UTC week. Vercel Schedules (weekly-report) calls /api/cron/weekly Mondays at 06:00 UTC with a bearer secret of at least 24 characters. It cleans expired data and emails totals when owner notifications are configured. Visitor counts approximate distinct weekly network addresses on Vercel with analytics enabled. Shared networks may undercount. Collaboration counts include only opted-in assistant leads with a matching topic.
- /admin/projects/github offers a preview and restore for unchanged projects among the latest 30 versioned updates. New drafts, older unversioned imports and subsequent edits are excluded. This changes portfolio data only.


### Database connectivity and Vercel Schedules

Use the Supabase transaction pooler (port 6543) for DATABASE_URL and the session pooler (port 5432) for DIRECT_URL, both for the same project. Prisma CLI uses DIRECT_URL when set. The runtime continues using DATABASE_URL. Before deploying, run `node scripts/prepare-env.mjs` and check the warnings. Then run `pnpm exec prisma migrate status` and `pnpm exec prisma migrate deploy`. Do not use db push, reset or seed to repair a populated production database.

The named weekly-report schedule replaces the legacy cron and keeps its authenticated GET route. It runs Mondays at 06:00 UTC (09:00 Türkiye time). Set CRON_SECRET in the Vercel project environment. Preview schedules start inactive; test against a separate database before enabling. Production Schedules are registered when the corresponding deployment becomes current. Check Observability → Schedules for next run and execution history.

## License

This project is currently for personal portfolio and educational purposes.

## Author

Ali Köroğlu

- GitHub: https://github.com/alikorogluts
- LinkedIn: https://linkedin.com/in/alikorogluts
- Email: alikorogluts@gmail.com
