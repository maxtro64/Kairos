# Kairos Backend API QA Report

## Verification Status

This is a static backend QA audit of the implemented API workflows. Live E2E execution is currently blocked because the local shell is timing out and PostgreSQL was previously unreachable at `localhost:5432`.

Before live verification, fix:

```bash
docker run --name kairos-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=kairos -p 5432:5432 -d postgres:16
npm.cmd run db:migrate
npm.cmd run db:generate
npm.cmd run test
```

Also note: `AUTH_BYPASS=true` bypasses page protection for local browsing, but API routes still rely on `requireUserId()`. Backend API E2E tests need a real authenticated session or mocked `auth()`.

## Workflow Results

| #   | Workflow                                                               | Status            | Notes                                                                                                                   |
| --- | ---------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| 1   | signup → onboarding → dashboard                                        | Partially covered | Server actions exist; needs live auth/session E2E.                                                                      |
| 2   | create goal → roadmap → task → subtask                                 | API present       | Needs integration test with ownership assertions.                                                                       |
| 3   | start timer → pause → resume → end session                             | API present       | Reliability logic exists; live DB test required.                                                                        |
| 4   | session save → quality rating → analytics update                       | Partial           | Focus session saves rating; understanding analytics are separate API, not automatically updated from session end.       |
| 5   | create note → autosave → reload → edit → export                        | API present       | Notes autosave and PDF export exist; live file/PDF test required.                                                       |
| 6   | flag confusion → radar update                                          | Partial           | Confusion flag saves on session; concept radar reads flagged/needs_revision concepts, not raw confusion flags directly. |
| 7   | AI revision → save revision history                                    | API present       | Needs Gemini key or mocked AI provider.                                                                                 |
| 8   | challenge generation → answer submission → AI evaluation → belt update | API present       | Needs mocked AI provider for deterministic QA.                                                                          |
| 9   | concept tag creation → concept linking → cross-topic revision          | API present       | Needs test for duplicate tag normalization and ownership.                                                               |
| 10  | spaced repetition → revision due → completion update                   | API present       | Flashcard review updates schedule; mastery connection needs stronger assertion.                                         |
| 11  | notification creation → read/unread update                             | API present       | Smart generation and read/unread APIs exist.                                                                            |
| 12  | user logout → session persistence safety                               | Partial           | Logout exists; timer/notes local recovery exists; needs browser E2E.                                                    |

## Detailed Workflow QA

### 1. Signup → Onboarding → Dashboard

Happy path:

- `signupAction` creates user, password hash, and empty profile.
- `completeOnboarding` creates initial goal.
- Dashboard layout redirects incomplete users to `/onboarding`.

Failure path:

- Duplicate email is rejected.
- Weak password and invalid email rejected by `authSchema`.

Unauthorized:

- Dashboard middleware/layout protects routes unless local `AUTH_BYPASS=true`.

Invalid input:

- Auth and onboarding schemas validate required fields.

Edge cases:

- OAuth user with missing profile should be redirected to onboarding.
- Existing user with incomplete onboarding should not access dashboard.

Issue:

- API-level E2E cannot run with only `AUTH_BYPASS`; API routes still return `401`.

Exact fix:

- Add test helper to mock `auth()` for API route tests.
- For browser E2E, create a seeded test user and sign in through credentials.

### 2. Goal → Roadmap → Task → Subtask

Happy path:

- Routes exist for goals, roadmaps, tasks, and subtasks.
- Services enforce ownership through nested `goal.userId` checks.

Failure path:

- Missing parent entities throw not found errors.

Unauthorized:

- API routes use `requireUserId()`.

Invalid input:

- Zod validation exists in roadmap validation module.

Edge cases:

- Deleting parent records cascades to child records.
- Reordering and status propagation need integration assertions.

Issue:

- Need transaction-level test that progress bubbles correctly after subtask status changes.

Exact fix:

- Add integration test that creates full hierarchy, updates a subtask to `mastered`, then asserts task/roadmap/goal progress.

### 3. Timer Start → Pause → Resume → End

Happy path:

- Focus session routes exist.
- Timer starts from subtask.
- Pause/resume/end actions are validated.

Failure path:

- Invalid subtask or session should return not found.

Unauthorized:

- `requireUserId()` enforced.

Invalid input:

- Invalid action and quality rating rejected.

Edge cases:

- Refresh/crash recovery covered by local storage helper tests.
- Active session recovery requires live DB test.

Issue:

- `beforeunload` autosave is best-effort; browser may cancel async request.

Exact fix:

- Use `navigator.sendBeacon` or `fetch(..., { keepalive: true })` for final autosave.

### 4. Session Save → Rating → Analytics Update

Happy path:

- Session saves quality rating and confusion flag.
- Analytics reads focus/session/understanding data.

Failure path:

- Invalid ratings rejected.

Unauthorized:

- Protected by auth.

Invalid input:

- Zod validates rating `1-5`.

Edge cases:

- Ending session without quality rating should not break analytics.

Issue:

- Understanding delta is not automatically created from session end.

Exact fix:

- Add optional `beforeUnderstanding` and `afterUnderstanding` to end-session payload, or keep the current separate `/api/analytics/understanding` call and test both together.

### 5. Notes Autosave → Reload → Edit → Export

Happy path:

- Note create/update routes exist.
- Autosave updates note content.
- PDF export routes exist.

Failure path:

- Missing note returns not found.
- Upload failure should show UI error.

Unauthorized:

- Notes routes are user-scoped.

Invalid input:

- Note title/content schema validates.

Edge cases:

- Corrupted local draft returns `null`.
- Empty note exports fallback text.

Issue:

- PDF export can be expensive and synchronous.

Exact fix:

- Move report generation to background queue before public beta.

### 6. Confusion Flag → Radar Update

Happy path:

- Session confusion flag saves.
- Concepts radar reads flagged concepts/subtasks.

Failure path:

- Invalid session update rejected.

Unauthorized:

- Protected by auth.

Invalid input:

- `confusionFlag` must be boolean.

Edge cases:

- A confusion flag without concept tags does not appear strongly in radar.

Issue:

- Radar does not directly aggregate raw `FocusSession.confusionFlag`.

Exact fix:

- Add radar query for recent confused sessions and surface their subtasks as weak areas even without concept tags.

### 7. AI Revision → Save Revision History

Happy path:

- Start session route creates AI revision session.
- Message route saves assistant/user messages.
- Summary route persists revision memory.

Failure path:

- Missing Gemini key throws safe API error.
- Rate limits protect AI route.

Unauthorized:

- Protected by auth.

Invalid input:

- Message and summary schemas validate.

Edge cases:

- Long notes are context-limited in prompt builder.

Issue:

- Tests need mocked Gemini responses.

Exact fix:

- Add provider interface and inject fake AI adapter in tests.

### 8. Challenge Generation → Evaluation → Belt Update

Happy path:

- Challenge generation and submission routes exist.
- AI evaluation updates result and mastery/belt state.

Failure path:

- Invalid answer under 8 characters rejected.
- AI failure returns safe error.

Unauthorized:

- Protected by auth.

Invalid input:

- Challenge type and answer schema validate.

Edge cases:

- Retrying failed challenge should not incorrectly upgrade belt.

Issue:

- Belt update needs deterministic test data instead of live AI.

Exact fix:

- Mock challenge evaluator and assert belt transition matrix.

### 9. Concept Tags → Linking → Cross-Topic Revision

Happy path:

- Concept routes exist for notes, subtasks, concept detail, and cross-topic generation.

Failure path:

- Missing note/concept/subtask returns not found.

Unauthorized:

- User-scoped concept queries.

Invalid input:

- Concept validation exists.

Edge cases:

- Duplicate tags should normalize to the same canonical tag.

Issue:

- Cross-topic revision depends on AI and needs mocked test.

Exact fix:

- Add unit tests for tag normalization and integration test for one concept linked across two roadmaps.

### 10. Spaced Repetition → Due → Completion

Happy path:

- Flashcard generation route exists.
- Review route updates interval and next review date.

Failure path:

- Invalid difficulty rejected.

Unauthorized:

- Protected by auth.

Invalid input:

- Difficulty enum validated.

Edge cases:

- Forgotten card should reset/shorten interval.
- Easy card should advance interval.

Issue:

- Mastery connection is indirect and needs explicit QA assertion.

Exact fix:

- Add test that repeated successful reviews influence mastery/retention signal once retention belt logic is finalized.

### 11. Notifications Read/Unread

Happy path:

- Notification center generates smart notifications.
- Read/unread update route exists.
- Mark all read exists.

Failure path:

- Missing notification returns not found.

Unauthorized:

- Protected by auth.

Invalid input:

- Read flag schema validates boolean.

Edge cases:

- Dedupe key prevents spam notifications.

Issue:

- Email transport is intentionally stubbed.

Exact fix:

- Add actual provider adapter before enabling email reminders.

### 12. Logout → Session Persistence Safety

Happy path:

- Logout action exists.
- Timer and notes local recovery persist unsaved work.

Failure path:

- Logout while timer is active should not erase local recovery state.

Unauthorized:

- After logout, protected routes redirect unless bypass enabled.

Invalid input:

- Not applicable.

Edge cases:

- Multiple tabs with same note/session can overwrite local drafts.

Issue:

- Needs browser E2E with active timer + logout.

Exact fix:

- Add Playwright test: start timer, type quick note, logout, login, recover active session.

## Broken Workflows

1. **Live backend E2E cannot run until PostgreSQL is reachable.**
   - Fix: start local Postgres or point `DATABASE_URL` to hosted Postgres.

2. **Local `AUTH_BYPASS=true` does not authenticate API requests.**
   - This is correct for safety, but it blocks API testing without a real session.
   - Fix: use real credential login in E2E or mock `auth()` in route tests.

3. **Understanding analytics are not automatically written when a focus session ends.**
   - Fix: pair end-session with understanding snapshot or add optional understanding fields to session end.

4. **Radar does not directly consume raw confusion-flag sessions.**
   - Fix: include recent confused subtasks in knowledge radar data.

5. **Email notifications are provider-ready but not actually sent.**
   - Fix: implement Resend/Postmark/Nodemailer adapter.

## Missing APIs

- Dedicated test/seed API for local E2E is missing.
- Background job status API for AI/PDF work is missing.
- Explicit analytics rollup API/job is missing.
- Real email digest delivery adapter is missing.

## Missing Validations

- File upload dimensions and image metadata validation should be stricter.
- PDF export range limits should cap broad semester exports.
- Concept tag normalization should be explicitly unit tested.
- Optional understanding ratings on session end are not supported yet.

## Missing Error Handling

- AI provider failures should return feature-specific fallback messages instead of generic `Unexpected server error`.
- PDF generation failures should return a user-safe export error.
- File upload provider failures should distinguish size/type/provider errors.

## Exact Fix Priority

1. Restore PostgreSQL connectivity and run migrations.
2. Add route-level integration tests with mocked `auth()`.
3. Add Playwright credential login E2E for the 12 workflows.
4. Mock Gemini provider for deterministic AI revision/challenge/flashcard tests.
5. Add direct confusion-flag radar aggregation.
6. Add session-end understanding snapshot support or enforce paired analytics call.
7. Add upload dimension validation and PDF export range caps.
8. Move AI/PDF heavy work to queue before beta scale.
