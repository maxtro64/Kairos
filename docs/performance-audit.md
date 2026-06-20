# Kairos Performance Audit

## Scalability Score

Current MVP score: **7/10 for 1k users**, **5/10 for 10k users**, **3/10 for 100k users** without queues/cache.

The product is structurally sound for an MVP, but AI calls, PDF generation, rich editor bundles, analytics aggregation, and revision scheduling need background infrastructure before serious scale.

## Performance Issues And Optimizations

| Area            | Bottleneck                                                                | Optimization Applied                                                            | Expected Impact                                                               |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Notes editor    | TipTap, KaTeX, lowlight, and editor extensions inflate the `/notes` route | Added `NotesWorkspaceLoader` with `next/dynamic` and `ssr: false`               | Lower initial server/client route pressure; editor loads only on notes screen |
| Focus companion | Rive runtime loaded with timer component                                  | Dynamically loaded `FocusCompanion`                                             | Faster focus page hydration, especially mobile                                |
| Notes API       | Unbounded-ish note list growth over time                                  | Added `take/skip` pagination with max page size 50                              | Stable API payload size as notes grow                                         |
| PDF reports     | Expensive render repeated by accidental refresh/download                  | Added private short cache headers                                               | Reduces repeated generation load                                              |
| DB queries      | Common status/date queries missing compound indexes                       | Added indexes for challenges, understanding snapshots, flashcards, study blocks | Faster dashboard, due queue, analytics, and challenge lookups                 |
| Profiling       | API latency not visible                                                   | Added `withApiTiming` helper and applied to notes list route                    | Structured latency logs for slow endpoint detection                           |

## Bottleneck List By Scale

### 100 users

- AI API cost spikes from flashcard/challenge/revision generation.
- Notes editor bundle is heavy on low-end mobile.
- PDF generation can block serverless functions if many users export repeatedly.

Fix:

- Keep rate limits.
- Lazy load editor and Rive.
- Cache/report queue for PDF exports.

### 1,000 users

- Session autosaves create frequent writes.
- Flashcard due queue queries grow.
- Dashboard analytics start scanning too much historical data.

Fix:

- Batch timer autosaves if needed.
- Keep compound indexes on `userId + date/status`.
- Add materialized daily learning summaries.

### 10,000 users

- AI provider latency/cost becomes the largest bottleneck.
- PDF generation needs background workers.
- Notes search and concept graph need specialized indexing.

Fix:

- Add Redis/BullMQ queue for AI and PDFs.
- Add pgvector or managed vector DB for semantic concept retrieval.
- Add Postgres read replica for analytics.

### 100,000 users

- Synchronous AI workflows and monolithic Next API deployment will strain.
- Analytics aggregation and notifications need scheduled workers.
- Object storage/CDN costs and image transformations become material.

Fix:

- Split worker service from web service.
- Introduce Redis, queue workers, read replicas, object CDN, and usage-based AI budgets.
- Precompute analytics and due queues.

## Database Indexing Plan

Already present or added:

- `FocusSession(userId, status, startedAt)`
- `Note(userId, subtaskId, updatedAt)`
- `Challenge(userId, status, createdAt)`
- `UnderstandingSnapshot(userId, source, createdAt)`
- `Flashcard(userId, nextReviewAt, intervalIndex)`
- `StudyBlock(userId, status, scheduledDate)`
- Concept join table indexes on reverse lookup IDs

Future:

- Postgres full-text index on `Note.contentText`.
- Partial index for unread notifications: `WHERE readAt IS NULL`.
- Monthly summary table keyed by `userId + month`.

## Caching Plan

- Browser/private cache for generated reports: 5 minutes.
- Redis cache for dashboard summary: 30-120 seconds.
- Redis cache for due flashcard count: 60 seconds.
- CDN/object cache for uploaded images.
- No long cache for notes/timer writes because data-loss perception matters.

## Queue And Background Job Plan

Add Redis + BullMQ or Railway/Render worker:

- `ai.revision.generate`
- `ai.challenge.generate`
- `ai.challenge.evaluate`
- `ai.flashcards.generate`
- `pdf.report.generate`
- `notifications.weeklyDigest`
- `analytics.dailyRollup`

Web API should enqueue, return job ID, and poll job status for long work.

## AI Cost Control Plan

- Keep per-user rate limits.
- Cache AI outputs by note hash + mode for flashcards/challenges.
- Use Gemini Flash by default, Pro only for explicitly hard contexts.
- Cap note context size by recency, concept relevance, and confusion flags.
- Track token/call counts per user per day.
- Add monthly AI budget guardrails before public launch.

## Lighthouse Targets

- Landing/auth/dashboard: 90+ performance.
- Focus/timer: 85+ mobile.
- Notes editor: 75+ mobile acceptable for MVP due editor weight, target 85 after further splitting.

## API Response Time Targets

- Simple reads: p95 under 250 ms.
- Dashboard/planning/analytics reads: p95 under 600 ms.
- Notes save/autosave: p95 under 300 ms.
- AI endpoints: p95 under 8 seconds synchronous MVP, later async queue.
- PDF generation: p95 under 10 seconds synchronous MVP, later async queue.
