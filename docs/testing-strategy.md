# Kairos Testing Strategy

## Goal

Kairos must protect learning data first: timer sessions, notes, progress, AI outputs, challenges, and revision schedules should not silently fail or disappear.

## Test Layers

### 1. Unit Tests

Tool: Vitest

Target:

- validation schemas
- schedule calculations
- timer recovery parsing
- notes draft parsing
- rate limiting
- AI response shape validation

Existing/created files:

- `src/features/auth/validation.test.ts`
- `src/features/timer/validation.test.ts`
- `src/features/timer/recovery.test.ts`
- `src/features/notes/validation.test.ts`
- `src/features/notes/draft.test.ts`
- `src/features/ai/validation.test.ts`
- `src/features/challenges/validation.test.ts`
- `src/lib/rate-limit.test.ts`
- `src/lib/api.test.ts`

Command:

```bash
npm run test:unit
```

### 2. Integration And API Tests

Tool: Vitest now, Supertest when route handlers are extracted behind a test server.

Target:

- invalid payloads return 400
- unauthorized requests return 401
- not-found ownership failures return 404
- rate limits return 429
- AI provider failure returns safe fallback

Command:

```bash
npm run test:api
```

Priority API test files to add next:

- `tests/api/goals.api.test.ts`
- `tests/api/focus-sessions.api.test.ts`
- `tests/api/notes.api.test.ts`
- `tests/api/revision.api.test.ts`
- `tests/api/challenges.api.test.ts`
- `tests/api/flashcards.api.test.ts`
- `tests/api/notifications.api.test.ts`

### 3. E2E Tests

Tool: Playwright

Created files:

- `tests/e2e/auth.spec.ts`
- `tests/e2e/core-routes.spec.ts`
- `tests/e2e/learning-workflows.spec.ts`
- `tests/e2e/mobile.spec.ts`
- `tests/e2e/accessibility.spec.ts`

Command:

```bash
npm run test:e2e
```

### 4. Auth Tests

Coverage:

- login page fields
- signup page fields
- credential login E2E once Postgres seed is available
- protected route redirect when `AUTH_BYPASS=false`
- dashboard access when authenticated

Next file:

- `tests/e2e/auth-flow.spec.ts`

### 5. Database Tests

Coverage:

- Prisma schema validation
- migration DDL generation
- migration deploy against CI Postgres
- cascade delete sanity
- user ownership query sanity

Commands:

```bash
npm run db:validate
npm run db:migration:check
npm run db:deploy
```

### 6. AI Endpoint Tests

Coverage:

- Gemini unavailable
- invalid AI JSON response
- rate limit
- challenge evaluation mapping
- flashcard generation validation

Approach:

- Mock Gemini adapter.
- Never call real AI in CI.
- Keep live AI smoke tests manual/staging only.

### 7. File Upload Tests

Coverage:

- reject non-image uploads
- reject oversized files
- provider failure fallback
- note image asset creation

Next files:

- `tests/api/uploads.api.test.ts`
- `src/features/notes/storage.test.ts`

### 8. Timer Persistence Tests

Coverage:

- corrupted local session does not crash
- valid local session is recovered
- pause/resume/end actions persist state
- beforeunload fallback stores local state

Current:

- `src/features/timer/recovery.test.ts`

Next:

- Playwright test for refresh recovery after active session.

### 9. Notes Autosave Tests

Coverage:

- draft serializes/deserializes
- corrupted draft ignored safely
- autosave updates server
- failed autosave leaves local draft

Current:

- `src/features/notes/draft.test.ts`

Next:

- Playwright test for edit → refresh → recovered draft.

### 10. Challenge Workflow Tests

Coverage:

- generate challenge
- submit invalid short answer
- submit valid answer with mocked evaluator
- belt upgrades only on pass
- failed challenge saves failed areas

Next:

- `tests/api/challenges.api.test.ts`

### 11. Mobile Responsiveness Tests

Tool: Playwright

Current:

- `tests/e2e/mobile.spec.ts`

Coverage:

- no horizontal overflow at 390px
- focus screen primary controls reachable
- notes editor loads on mobile
- challenge/revision screens do not overlap

### 12. Accessibility Tests

Tools:

- Playwright
- `@axe-core/playwright`

Current:

- `tests/e2e/accessibility.spec.ts`

Coverage:

- no critical WCAG A/AA violations on core routes

## Lighthouse

Tool: Lighthouse CI

Config:

- `.lighthouserc.json`

Command:

```bash
npm run test:lighthouse
```

Targets:

- Performance: 75+ minimum for MVP
- Accessibility: 90+
- Best practices: 85+

## Priority Order

1. Unit/API validation tests for data safety.
2. Timer persistence and notes autosave tests.
3. Auth and protected route tests.
4. Challenge/AI mocked workflow tests.
5. Mobile smoke tests.
6. Accessibility smoke tests.
7. Lighthouse CI.
8. Full database integration suite.

## Coverage Targets

MVP:

- Unit tests: 70% critical logic
- API validation: all public mutation routes
- E2E: all core routes load
- Mobile: top 5 routes
- Accessibility: no critical issues

Beta:

- Unit tests: 80% critical logic
- API integration: 12 core workflows
- E2E: auth, notes, timer, challenge, flashcards, notifications
- Database: migration + cascade + ownership tests

Production:

- Unit tests: 85% critical logic
- E2E on every main merge
- Nightly full workflow E2E
- Lighthouse budget enforced
- AI provider mocked in CI and live-smoked in staging

## CI Integration

The GitHub Actions CI now runs:

```bash
npm ci --legacy-peer-deps
npm run db:generate
npm run typecheck
npm run lint:ci
npm run test
npx playwright install --with-deps chromium
npm run test:e2e
npx prisma validate
npm run db:migration:check
npm audit --audit-level=high
npm run build:ci
npm run test:lighthouse
```

## Failure Handling

- Any failed test blocks deploy.
- Playwright stores trace, screenshot, and video on failure.
- Lighthouse failure blocks only accessibility errors; performance starts as warning.
- AI live provider failures should never block CI because AI is mocked.

## Local Setup

Install new test dependencies:

```bash
npm install
npx playwright install chromium
```

Run full suite:

```bash
npm run test:all
npm run test:e2e
npm run test:lighthouse
```
