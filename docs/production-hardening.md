# Kairos Production Hardening Checklist

## Critical Reliability

- Timer sessions persist to the API every 30 seconds and to local storage on tab close or visibility changes.
- Notes autosave every 10 seconds and keep a local draft every 3 seconds until the API save succeeds.
- AI routes return user-safe fallback errors and are rate-limited per user.
- Health endpoints:
  - `/api/health` for uptime checks.
  - `/api/ready` for database readiness checks.

## Required Pre-Deploy Checks

```bash
npm run db:generate
npm run typecheck
npm run lint:ci
npm run test
npm run build:ci
```

## Database

- Apply Prisma migrations before production release.
- Verify indexes for session recovery, notes lookup, due flashcards, and notifications.
- Back up PostgreSQL before migrations.

## Monitoring

- Uptime monitor: `GET /api/health` every minute.
- Readiness monitor: `GET /api/ready` every five minutes.
- Alert on repeated `not_ready` responses, 5xx spikes, or AI 429 spikes.
- Keep logs structured JSON and avoid secrets in log context.

## Mobile QA

- Check `/dashboard`, `/focus`, `/notes`, `/revision`, `/challenges`, `/notifications` at 390px and 768px widths.
- Confirm controls are reachable without horizontal scrolling.
- Confirm timer and note save states remain visible on mobile.
- Browser smoke target: authenticated app routes should keep primary actions above the fold at 390px where possible.

## Test Coverage Targets

- Unit/API validation: auth, focus timer, notes, AI revision, challenge evaluation, rate limiting.
- Frontend state: auth form, notification empty/read states, recovery fallbacks.
- Next step before public beta: add Playwright authenticated smoke tests for `/focus`, `/notes`, `/revision`, `/challenges`, and `/notifications`.

## AI Failure QA

- Temporarily remove `GEMINI_API_KEY`.
- Confirm revision, challenge, flashcard, and concept generation show fallback errors without data loss.
- Re-enable the key and retry the same action.
