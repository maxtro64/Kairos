# Kairos PostgreSQL and Prisma Optimization Audit

## Current Score

Database readiness: **7/10 for MVP**, **5/10 for 10k users**, **3/10 for 100k users** without rollups, queues, and search indexes.

Kairos is correctly modeled as relational data. PostgreSQL remains the right primary database because mastery, concepts, sessions, challenges, flashcards, and analytics all depend on trustworthy relationships and time-series querying.

## Schema Problems

1. **No global soft delete strategy**
   - `Goal` has `archived`, but notes, tasks, subtasks, flashcards, sessions, and challenges do not.
   - Risk: destructive deletes can remove learning history that analytics and reports depend on.
   - Recommendation: add `archivedAt` or `deletedAt` to user-owned content tables before public launch.

2. **Notes search is not yet database-native**
   - `Note.contentText` is indexed only by relational/time filters.
   - Risk: global search will degrade into sequential scans as notes grow.
   - Recommendation: add a PostgreSQL full-text `GIN` index through a SQL migration:

```sql
CREATE INDEX note_content_text_search_idx
ON "Note"
USING GIN (to_tsvector('english', "contentText"));
```

3. **Analytics are computed from raw events**
   - Sessions, snapshots, challenges, and flashcard reviews are queried directly.
   - Risk: dashboard and reports slow down with long-term users.
   - Recommendation: add daily rollup tables:
     - `DailyLearningSummary`
     - `ConceptDailySummary`
     - `UserRetentionSummary`

4. **Large JSON fields live in hot rows**
   - `Note.contentJson`, `Challenge.sourceContext`, and `JournalEntry.aiInsight` are flexible but can make rows heavy.
   - Risk: fetching metadata accidentally pulls heavy JSON.
   - Recommendation: keep using `select` aggressively; split note versions/history into a separate table later.

5. **No archival partitioning**
   - Focus sessions, flashcard reviews, AI messages, and notifications grow indefinitely.
   - Recommendation: archive by date after 12-18 months or move old event rows to cold tables.

## Index Plan

Added/confirmed useful Prisma indexes:

- `Goal(userId, status, archived)`
- `Goal(userId, deadline)`
- `Roadmap(goalId, status)`
- `Task(roadmapId, status)`
- `Subtask(taskId, status)`
- `Subtask(status, updatedAt)`
- `FocusSession(userId, status, startedAt)`
- `FocusSession(userId, confusionFlag, startedAt)`
- `Note(userId, subtaskId, updatedAt)`
- `Note(userId, template, updatedAt)`
- `Concept(userId, tag)` unique
- `Concept(userId, label)`
- `Challenge(userId, status, createdAt)`
- `Challenge(subtaskId, type, passed)`
- `MasteryRecord(userId, belt)`
- `MasteryRecord(userId, updatedAt)`
- `Flashcard(userId, nextReviewAt, intervalIndex)`
- `FlashcardReview(userId, difficulty, reviewedAt)`
- `Notification(userId, readAt, createdAt)`

Recommended SQL-only indexes:

```sql
CREATE INDEX note_content_text_search_idx
ON "Note"
USING GIN (to_tsvector('english', "contentText"));

CREATE INDEX notification_unread_idx
ON "Notification" ("userId", "createdAt")
WHERE "readAt" IS NULL;

CREATE INDEX focus_session_completed_started_idx
ON "FocusSession" ("userId", "startedAt")
WHERE "status" = 'completed';
```

## Query Optimization Plan

### Hierarchy queries

Use `select` instead of broad `include` for dashboard cards. Fetch full nested hierarchy only on the roadmap screen.

Avoid:

```ts
include: {
  roadmaps: {
    include: {
      tasks: {
        include: {
          subtasks: true;
        }
      }
    }
  }
}
```

on every dashboard load.

Prefer:

```ts
select: { id: true, title: true, progress: true, status: true }
```

### Notes

- Paginate note lists with `take` and `skip` or cursor pagination.
- Fetch `contentJson` only when opening a specific note.
- Use full-text search for global search.
- Store note images in object storage, never Postgres.

### Sessions

- Keep autosave writes scoped to active session rows.
- For analytics, query by `userId + startedAt`.
- Add daily rollups once users have more than a few thousand sessions.

### Analytics

Move from raw aggregation to rollups:

```text
FocusSession / UnderstandingSnapshot / Challenge / FlashcardReview
→ daily worker
→ DailyLearningSummary
→ dashboard reads
```

### Concept graph

- Keep join tables normalized.
- Paginate concept detail views.
- Add graph cache for frequently viewed concepts.
- Use `Concept(userId, tag)` for exact lookup and full-text/vector search for discovery.

### Challenge history

- Query by `userId + status + createdAt` for arena views.
- Query by `subtaskId + type + passed` for belt criteria.
- Avoid loading `sourceContext` in list views.

### Revision due

- Query flashcards with `userId + nextReviewAt`.
- Cap due queue page size.
- Precompute due counts per user daily if dashboard traffic grows.

## N+1 Risk Areas

1. Concept detail pages loading notes, sessions, challenges, and roadmaps separately per concept.
2. Dashboard analytics fetching nested relations for each goal/task.
3. Flashcard review UI fetching concept/subtask one card at a time.
4. Reports fetching notes and assets for broad date ranges.

Fix:

- Batch queries with `findMany` and `where: { id: { in: ids } }`.
- Use relation includes only for one screen-level query, not inside loops.
- Use `select` to avoid large JSON fields.

## Pagination Plan

Use cursor pagination for feeds/history:

- Notes: `updatedAt + id`
- Sessions: `startedAt + id`
- Challenges: `createdAt + id`
- Notifications: `createdAt + id`
- Flashcards due: `nextReviewAt + id`

MVP can use `take/skip` for small lists, but cursor pagination should replace it before public beta.

## Archival Strategy

Keep hot tables small:

- Archive completed focus sessions older than 18 months.
- Archive AI revision messages older than 12 months unless summarized.
- Archive read notifications older than 90 days.
- Keep notes, mastery records, flashcards, and challenge outcomes indefinitely.

Cold archival options:

- `ArchivedFocusSession`
- `ArchivedAIRevisionMessage`
- Object storage JSON dumps by user/month

Do not delete learning proof unless the user requests account deletion.

## Backup And Restore Strategy

Production:

- Daily automated backups.
- Point-in-time recovery if provider supports it.
- Weekly restore drill into staging.
- Backup before every schema migration.
- Keep separate staging and production databases.

Restore drill:

1. Create temporary restore database.
2. Restore latest backup.
3. Run `npm run db:deploy`.
4. Run smoke checks:
   - auth
   - dashboard
   - notes
   - focus session
   - flashcards due query
5. Compare row counts for critical tables.

## Final Recommendation

PostgreSQL + Prisma is the right core. The next real scale step is not MongoDB or a rewrite. It is:

1. Add full-text note search.
2. Add daily analytics rollups.
3. Move AI/PDF work to queues.
4. Add Redis for cache/rate limits/job status.
5. Add read replicas once analytics traffic grows.
