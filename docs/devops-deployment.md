# Kairos DevOps Deployment Runbook

## Files Added

- `.env.local.example`
- `.env.development.example`
- `.env.staging.example`
- `.env.production.example`
- `vercel.json`
- `railway.json`
- `render.yaml`
- `Procfile`
- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`
- `scripts/validate-env.mjs`
- `scripts/predeploy.mjs`

## Environment Strategy

Never commit real secrets. Use the example files as templates only.

Required in every environment:

```bash
APP_ENV
DATABASE_URL
AUTH_SECRET
AUTH_URL
NEXT_PUBLIC_APP_URL
```

Required in production:

```bash
GEMINI_API_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
CRON_SECRET
```

Production must also configure one upload provider:

```bash
CLOUDINARY_CLOUD_NAME
CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET
```

or:

```bash
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_STORAGE_BUCKET
```

Validate env locally:

```bash
npm run validate:env
```

Validate a specific file:

```bash
ENV_FILE=.env.production npm run validate:env
```

## Local Commands

```bash
npm ci --legacy-peer-deps
npm run db:generate
npm run db:migrate
npm run dev
```

Pre-deploy verification:

```bash
npm run predeploy
```

## Production Readiness Gates

Every production deploy must pass:

```bash
npm run validate:env
npm run db:generate
npm run db:deploy
npm run typecheck
npm run lint:ci
npm run test
npm run build:ci
```

Readiness endpoints:

```bash
GET /api/health
GET /api/ready
```

`/api/health` is a lightweight liveness check. `/api/ready` verifies environment
validation, PostgreSQL connectivity, and Redis availability when production mode is
enabled.

## Redis and Queues

Kairos uses Upstash Redis REST for production rate limiting. If Redis is not
configured, local development falls back to in-memory buckets. Production readiness
fails when Redis is missing.

Background work uses the `BackgroundJob` table. The first worker contract supports
meaningful notification generation and can be extended for PDF exports, AI retries,
and digest email work.

Run due jobs:

```bash
npm run jobs:run
```

Scheduled route:

```bash
GET or POST /api/cron/jobs
Authorization: Bearer $CRON_SECRET
```

Vercel cron calls `/api/cron/jobs` every 15 minutes. Railway/Render should configure
an equivalent scheduled HTTP call or worker process.

## Backup Strategy

Minimum production policy:

- Enable managed PostgreSQL point-in-time recovery when available.
- Run daily logical backups with `pg_dump` to private object storage.
- Keep 7 daily, 4 weekly, and 6 monthly restore points.
- Test restore monthly against a staging database before trusting backups.

Manual logical backup:

```bash
pg_dump "$DATABASE_URL" --format=custom --file="kairos-$(date +%F).dump"
```

Restore drill:

```bash
pg_restore --clean --if-exists --dbname "$STAGING_DATABASE_URL" kairos-YYYY-MM-DD.dump
```

## Rollback Strategy

1. Pause deploys.
2. Revert to the last known good Vercel/Railway/Render deployment.
3. If a migration is involved, prefer forward-fix migrations. Only restore the
   database from backup when data corruption is confirmed.
4. Verify `/api/ready`, auth, timer recovery, notes autosave, and AI endpoints.
5. Resume cron jobs after the app is healthy.

Production build:

```bash
npm run build:ci
```

Production start:

```bash
npm run start
```

## Prisma Migration Workflow

Local schema change:

```bash
npm run db:migrate
```

Production deploy:

```bash
npm run db:deploy
```

Rules:

- Never run `prisma migrate reset` against staging or production.
- Back up production before migration deploys.
- Run migrations before shifting traffic to a new release.
- If a migration is risky, deploy it separately before application code.

## Vercel Deployment

Use Vercel for the Next.js application.

Build command:

```bash
npm run validate:env && npm run db:generate && npm run build:ci
```

Install command:

```bash
npm ci --legacy-peer-deps
```

Required Vercel env vars:

```bash
APP_ENV=production
DATABASE_URL
AUTH_SECRET
AUTH_URL
NEXT_PUBLIC_APP_URL
GEMINI_API_KEY
```

Add storage/email variables as needed.

Preview deployments:

- Enable Vercel GitHub integration.
- Pull requests get preview URLs automatically.
- Use staging database or isolated preview DBs for destructive testing.

Production deployment:

```bash
vercel --prod
```

## Railway Deployment

Use Railway when deploying the full Next.js server with PostgreSQL in the same platform.

Railway uses `railway.json`.

Start command:

```bash
npm run db:deploy && npm run start
```

Health check:

```bash
/api/health
```

Provision PostgreSQL:

```bash
railway add postgresql
railway variables set APP_ENV=production
railway variables set AUTH_SECRET=...
railway variables set AUTH_URL=https://your-domain
railway variables set NEXT_PUBLIC_APP_URL=https://your-domain
railway variables set GEMINI_API_KEY=...
```

## Render Deployment

Render uses `render.yaml`.

Build command:

```bash
npm ci --legacy-peer-deps && npm run validate:env && npm run db:generate && npm run build:ci
```

Start command:

```bash
npm run db:deploy && npm run start
```

Health check path:

```bash
/api/health
```

## PostgreSQL Production Database

Recommended:

- Managed PostgreSQL on Railway, Render, Supabase, Neon, or RDS.
- Automated daily backups.
- Point-in-time recovery if available.
- Separate DBs for staging and production.
- SSL required for production connection strings.

Indexes are defined in `prisma/schema.prisma`; deploy them through migrations.

## CI/CD Pipeline

Every pull request and main push runs:

```bash
npm ci --legacy-peer-deps
npm run db:generate
npm run typecheck
npm run lint:ci
npm run test
npx prisma validate
npm audit --audit-level=high
npm run build:ci
```

Production deployment from `main`:

1. CI must pass.
2. `prisma migrate deploy` runs against `PRODUCTION_DATABASE_URL`.
3. Vercel deploy hook triggers production deployment.

Required GitHub secrets:

```bash
PRODUCTION_DATABASE_URL
VERCEL_DEPLOY_HOOK_URL
```

Optional if using CLI-based deploys:

```bash
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
RAILWAY_TOKEN
RENDER_API_KEY
```

## Monitoring

Uptime monitor:

```bash
GET /api/health
```

Readiness monitor:

```bash
GET /api/ready
```

Recommended alerts:

- `/api/health` fails for 2 consecutive minutes.
- `/api/ready` returns 503.
- 5xx rate exceeds 1 percent for 5 minutes.
- AI endpoints produce repeated 429s or provider errors.
- Database connection pool saturation.

## Rollback Workflow

Vercel rollback:

```bash
vercel rollback
```

Railway rollback:

```bash
railway deployments
railway rollback <deployment-id>
```

Render rollback:

- Open Render dashboard.
- Select previous successful deploy.
- Click rollback/redeploy.

Database rollback rules:

- Prefer forward-fix migrations.
- Do not roll back app code behind a non-backward-compatible migration.
- If a migration must be reversed, create a new Prisma migration that restores compatibility.
- Restore from backup only for data corruption or destructive migration failure.

Emergency procedure:

1. Pause deployments.
2. Check `/api/ready`.
3. Roll back app release.
4. If DB issue persists, disable write-heavy features through env/config or deploy a hotfix.
5. Restore DB only after confirming backup timestamp and data-loss window.
