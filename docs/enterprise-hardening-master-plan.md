# Kairos Enterprise Hardening Master Plan

## Executive Position

Kairos is currently a strong MVP/private-alpha codebase. It is not yet a 10/10 enterprise-grade system. Moving it there requires staged hardening, not a rewrite.

This plan preserves the current architecture:

- Next.js app routes
- feature-based frontend modules
- Prisma/PostgreSQL core data model
- Auth.js
- Gemini integration
- storage abstraction
- existing UI system

The goal is to harden intelligently without breaking existing learning workflows.

## Current Readiness

| Area        | Current State       | Target                       |
| ----------- | ------------------- | ---------------------------- |
| Security    | 6.5/10              | 9+/10                        |
| Performance | 6/10                | 9/10                         |
| Scalability | 5/10 past 10k users | 8+/10                        |
| Testing     | scaffolded          | enforced CI gates            |
| UI system   | coherent MVP        | production design system     |
| DevOps      | configured          | staging/prod verified        |
| Database    | modeled well        | indexed, migrated, backed up |

Critical blockers before public launch:

1. PostgreSQL must be connected and migrated.
2. `AUTH_BYPASS` must be disabled outside local demo.
3. Production auth must be tested.
4. Upload provider must be configured and hardened.
5. AI flows must be tested with mocked and real provider paths.
6. E2E/mobile/a11y tests must run in CI.

---

# Phase 1: Complete Security Hardening

## 1. Authentication Security

### Issue

Auth.js is implemented, but production auth has not been verified. Local `AUTH_BYPASS=true` is useful for demos but dangerous if misconfigured.

### Fix

- Fail validation if `APP_ENV=production` and `AUTH_BYPASS=true`.
- Verify secure cookies in staging.
- Ensure sessions expire and redirects happen after expiry.
- Add auth rate limiting.

### Exact Files

- `src/lib/auth-bypass.ts`
- `src/lib/env.ts`
- `scripts/validate-env.mjs`
- `src/auth.config.ts`
- `src/features/auth/actions.ts`
- `src/middleware.ts`

### Implementation Order

1. Add production env assertion for `AUTH_BYPASS`.
2. Add auth action rate limit.
3. Add staging cookie verification checklist.
4. Add Playwright auth flow tests.

## 2. Authorization Security

### Issue

Most service queries use `userId`, but cross-user authorization is not fully tested.

### Fix

- Keep ownership checks at service layer.
- Add route-level authorization tests using two users.
- Introduce helper patterns for ownership assertions.

### Exact Files

- `src/lib/api.ts`
- `src/features/**/service.ts`
- `tests/api/*.api.test.ts`

### Implementation Order

1. Add `assertOwnedResource` helper only if repeated ownership logic grows.
2. Add API tests for notes/goals/sessions/challenges/flashcards.
3. Block merge if cross-user tests fail.

## 3. AI Security

### Issue

Student notes are untrusted input. They can contain prompt-injection instructions.

### Fix

- Add untrusted context delimiters.
- Add prompt-injection warning to every AI system prompt.
- Validate all AI JSON responses with Zod.
- Rate-limit AI routes using Redis before public beta.
- Add fallback UI for provider failure.

### Exact Files

- `src/features/ai/context-builder.ts`
- `src/features/ai/gemini.ts`
- `src/features/ai/revision-service.ts`
- `src/features/challenges/ai.ts`
- `src/features/flashcards/ai.ts`
- `src/features/concepts/ai.ts`
- `src/features/journal/ai.ts`
- `src/lib/rate-limit.ts`

### Implementation Order

1. Add `sanitizeAiContext()` helper.
2. Wrap note/session content as untrusted text.
3. Add prompt-injection tests.
4. Move rate limiting to Redis.
5. Add AI request budget per user.

## 4. Input Validation

### Issue

Core DTOs are validated with Zod, but query params, uploads, and PDF ranges need stricter validation.

### Fix

- Validate all query params.
- Add upload validation.
- Cap report export ranges.
- Validate note JSON shape more strictly.

### Exact Files

- `src/features/**/validation.ts`
- `src/app/api/**/route.ts`
- `src/features/notes/storage.ts`
- `src/features/reports/validation.ts`

### Implementation Order

1. Add reusable pagination schema.
2. Add upload schema and file sniffing.
3. Add PDF export range caps.
4. Add tests for invalid query params.

## 5. XSS Protection

### Issue

TipTap JSON is safer than raw HTML, but future markdown/HTML rendering can introduce XSS.

### Fix

- Never render note HTML with `dangerouslySetInnerHTML`.
- Sanitize any future markdown/HTML with DOMPurify.
- Validate image URLs.
- Add CSP.

### Exact Files

- `src/features/notes/notes-workspace.tsx`
- `src/features/reports/pdf.tsx`
- `next.config.ts`

### Implementation Order

1. Add image URL allowlist.
2. Add CSP after storage domains are finalized.
3. Add XSS regression tests.

## 6. Upload Security

### Issue

Upload route needs stronger file validation.

### Fix

- Enforce max size.
- Validate MIME.
- Validate extension.
- Validate magic bytes/file signature.
- Block executable content.
- Generate random file names.

### Exact Files

- `src/app/api/notes/images/route.ts`
- `src/features/notes/storage.ts`
- `src/features/notes/validation.ts`

### Implementation Order

1. Add allowed type list.
2. Add byte signature check.
3. Add size limit.
4. Add tests for fake image/executable upload.

## 7. Rate Limiting

### Issue

Current limiter is in-memory and not safe across serverless instances.

### Fix

- Use Redis/Upstash for distributed limits.
- Apply to auth, AI, uploads, and PDF exports.

### Exact Files

- `src/lib/rate-limit.ts`
- `src/app/api/**/route.ts`

### Implementation Order

1. Keep in-memory limiter for local.
2. Add Redis adapter.
3. Key limits by `userId`, IP, and route.

## 8. Secure Headers

### Issue

Basic headers exist; CSP and HSTS need production configuration.

### Fix

- Add CSP.
- Add HSTS in production.
- Keep X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy.

### Exact Files

- `next.config.ts`

### Implementation Order

1. Define storage/image domains.
2. Add CSP in report-only mode.
3. Enforce CSP after testing.

## 9. WebSocket Security

### Issue

Socket.io is listed in target stack but not currently implemented as a live module.

### Fix

- When added, require authenticated handshake.
- Validate token/session.
- Scope rooms by user.
- Disconnect unauthorized clients.

### Exact Files

- future `src/server/socket.ts`
- future `src/features/realtime/**`

### Implementation Order

1. Do not add Socket.io until a real-time feature needs it.
2. Add auth middleware before any room events.

## 10. Logging Security

### Issue

Logger filters obvious secrets, but prompts/notes/emails must never be logged.

### Fix

- Do not log request bodies.
- Add denylist for email, prompt, note, content.
- Add logger tests.

### Exact Files

- `src/lib/logger.ts`
- `src/lib/api.ts`

---

# Phase 2: Complete Performance Optimization

## Frontend Optimizations

### Issues

- Notes editor bundle is heavy.
- Rive runtime is heavy.
- Focus timer re-renders every second.
- Planning and analytics screens can overflow on mobile.

### Fixes

- Continue route-based dynamic imports.
- Memoize timer clock.
- Split notes editor into sidebar/toolbar/editor.
- Add mobile nav and responsive agenda view.
- Add performance budgets with Lighthouse CI.

### Exact Files

- `src/features/notes/notes-workspace-loader.tsx`
- `src/features/notes/notes-workspace.tsx`
- `src/features/timer/focus-timer.tsx`
- `src/features/planning/planner-board.tsx`
- `.lighthouserc.json`

## Backend Optimizations

### Issues

- Analytics still mostly read raw tables.
- PDF generation is synchronous.
- AI requests are synchronous.
- Notes search lacks full-text index.

### Fixes

- Add rollup tables.
- Add background jobs.
- Add Redis cache.
- Add full-text search.
- Use `select` aggressively.

### Exact Files

- `prisma/schema.prisma`
- `src/features/analytics/service.ts`
- `src/features/reports/service.ts`
- `src/features/ai/**`

---

# Phase 3: Scalability Hardening

## Required Infrastructure

1. PostgreSQL managed database.
2. Redis/Upstash.
3. Queue worker.
4. Object storage CDN.
5. Error monitoring.
6. Uptime monitoring.

## Background Jobs

Add queue jobs for:

- AI revision generation
- challenge generation
- challenge evaluation
- flashcard generation
- PDF report generation
- weekly digest
- analytics rollups

## Exact Future Files

- `src/lib/queue.ts`
- `src/workers/ai.worker.ts`
- `src/workers/pdf.worker.ts`
- `src/workers/analytics.worker.ts`
- `src/app/api/jobs/[jobId]/route.ts`

Do not add this until Redis is configured.

---

# Phase 4: Workflow Verification

## Required E2E Tests

1. signup → onboarding → dashboard
2. goal → roadmap → task → subtask
3. timer start → pause → resume → save
4. note autosave → reload → recovery
5. AI revision → history save
6. challenge generation → answer → evaluation
7. belt progression
8. analytics updates
9. concept linking
10. flashcard generation
11. spaced repetition
12. notification flow
13. logout/session persistence

## Exact Files

- `tests/e2e/auth.spec.ts`
- `tests/e2e/core-routes.spec.ts`
- `tests/e2e/learning-workflows.spec.ts`
- future `tests/e2e/full-user-journey.spec.ts`
- future `tests/api/*.api.test.ts`

## Implementation Order

1. Connect Postgres.
2. Seed test user.
3. Disable auth bypass for auth tests.
4. Mock Gemini for deterministic tests.
5. Run Playwright in CI.

---

# Phase 5: UI/UX System Hardening

## Issues

- Mobile navigation incomplete.
- Settings route missing.
- Some screens repeat empty/loading/error states manually.
- Drag planner needs keyboard alternative.

## Fix

Add reusable components:

- `PageHeader`
- `MetricCard`
- `EmptyState`
- `InlineError`
- `LoadingPanel`
- `SaveStatus`
- `AIFallbackNotice`
- `ConfirmDialog`
- `FieldSelect`
- `StatusBadge`

## Exact Files

- `src/components/ui/**`
- `src/components/layout/app-shell.tsx`
- `src/app/(dashboard)/settings/page.tsx`

---

# Phase 6: Theme Toggle System

## Current State

Kairos is dark-first. Light mode is not complete.

## Requirements

- CSS variable design tokens.
- Persistent theme in Zustand or localStorage.
- No hydration mismatch.
- System theme support.
- Theme-safe charts, editor, code blocks.

## Exact Files

- `src/app/globals.css`
- `src/components/layout/theme-provider.tsx`
- `src/components/layout/theme-toggle.tsx`
- `src/store/app-store.ts`
- `src/components/layout/app-providers.tsx`

## Implementation Order

1. Define semantic CSS variables.
2. Add pre-hydration theme script.
3. Add Zustand-backed theme store.
4. Add toggle to shell.
5. Audit each feature screen for hardcoded colors.

---

# Phase 7: Testing And QA

## Current State

Testing scaffold exists.

## Required Next Tests

- API authorization tests.
- Upload tests.
- AI mocked provider tests.
- Timer refresh persistence E2E.
- Notes autosave recovery E2E.
- Challenge belt matrix tests.
- Lighthouse CI.

## Exact Files

- `vitest.config.ts`
- `playwright.config.ts`
- `tests/e2e/**`
- `tests/api/**`
- `.github/workflows/ci.yml`

---

# Phase 8: DevOps And Deployment

## Current State

DevOps foundation exists:

- CI
- deploy workflow
- Vercel config
- Railway config
- Render config
- env validation
- health/ready endpoints

## Required Before Production

1. Real staging environment.
2. Production Postgres with backups.
3. Sentry.
4. Uptime monitor.
5. Log drain.
6. Secrets configured in platform.
7. Rollback drill.

## Exact Files

- `.github/workflows/ci.yml`
- `.github/workflows/deploy.yml`
- `docs/devops-deployment.md`
- `docs/launch-readiness-review.md`

---

# Enterprise Implementation Order

## Sprint 1: Non-Negotiable Launch Safety

1. Connect Postgres.
2. Run migrations.
3. Disable auth bypass outside local.
4. Verify auth.
5. Verify notes/timer persistence.
6. Add upload validation.
7. Add AI prompt sanitization.

## Sprint 2: Testing And Workflow Proof

1. Add API auth tests.
2. Add Playwright full workflow tests.
3. Mock Gemini.
4. Add upload tests.
5. Add mobile/a11y CI checks.

## Sprint 3: Performance And Scale

1. Add Redis.
2. Move AI/PDF to queues.
3. Add analytics rollups.
4. Add full-text note search.
5. Add cache for dashboard summaries.

## Sprint 4: UI System And Theme

1. Add theme provider.
2. Add theme toggle.
3. Add reusable UI states.
4. Add settings route.
5. Fix mobile navigation.

## Sprint 5: Production Readiness

1. Sentry.
2. Uptime monitoring.
3. Backup/restore drill.
4. Security header scan.
5. Load testing.
6. Launch checklist sign-off.

---

# What Not To Do

- Do not rewrite Prisma/Nest/Next architecture right now.
- Do not add Socket.io until a real-time feature needs it.
- Do not move to MongoDB.
- Do not add Kubernetes.
- Do not build queue infrastructure before Redis/provider is chosen.
- Do not trust local auth bypass as real auth.
- Do not launch with real student data before DB/auth/storage/AI are verified.

## Final Target

Kairos becomes production-grade when:

- Every core workflow has E2E proof.
- Auth bypass is impossible in production.
- AI and uploads are hardened.
- Notes/timer cannot silently lose work.
- Database is backed up and migrated.
- Mobile UI passes smoke tests.
- Monitoring catches failures before users report them.
- Heavy jobs run outside request/response paths.
