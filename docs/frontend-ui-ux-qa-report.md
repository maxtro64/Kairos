# Kairos Frontend UI/UX QA Report

## Overall Status

Frontend readiness: **7/10 for MVP demo**, **5.5/10 for beta**, **not launch-ready yet** without mobile/browser E2E, accessibility scans, and a few UX fixes.

The visual direction is consistent: dark-first, black/white, minimal, violet accent, compact cards, and mastery-oriented language. The main risk is that the app has grown feature-complete faster than the component system has matured. Several screens repeat patterns manually, and heavy screens like Notes and Focus need extra mobile/accessibility polish.

## Component Issues

### 1. App Shell Navigation

File:

- `src/components/layout/app-shell.tsx`

Issues:

- Desktop sidebar exists, but mobile navigation is minimal. On small screens, users only see the top Kairos link and no obvious route navigation.
- No active route state, so users cannot tell where they are.
- Sidebar can become long as features grow.

Exact fixes:

- Add mobile bottom nav or slide-over menu.
- Add active link styling via `usePathname()` in a client nav component.
- Group secondary features like Reports/Notifications under a More menu later.

Suggested reusable component:

- `AppNav`
- `MobileNav`
- `NavItem`

### 2. Cards And Form Repetition

Files:

- `src/features/*/*.tsx`
- `src/components/ui/card.tsx`
- `src/components/ui/input.tsx`
- `src/components/ui/textarea.tsx`

Issues:

- Many feature screens manually repeat page hero, metric cards, empty states, and select styling.
- Select elements use raw class strings repeatedly.
- Empty states are text-only in several places.

Exact fixes:

- Add reusable `PageHeader`, `MetricCard`, `EmptyState`, `FieldSelect`, `InlineError`, and `SaveStatus` components.
- Replace raw `<select>` styling with one shared component.

### 3. Notes Editor

Files:

- `src/features/notes/notes-workspace.tsx`
- `src/features/notes/notes-workspace-loader.tsx`

Issues:

- Good: editor is now dynamically loaded.
- Toolbar buttons have labels/titles, but icon-only controls need stronger focus-visible styles.
- Autosave status is present, but not visually prominent enough for a “never lose notes” product promise.
- On mobile, two-column layout collapses but editor toolbar may wrap into dense rows.
- Image upload errors are not surfaced separately from generic errors.

Exact fixes:

- Add sticky editor save bar on mobile.
- Add `aria-pressed` for active toolbar states.
- Add upload-specific error state.
- Add skeleton editor loading state that matches final layout.

Suggested reusable component:

- `EditorToolbarButton`
- `AutosaveStatus`

### 4. Focus Timer

Files:

- `src/features/timer/focus-timer.tsx`
- `src/features/timer/focus-companion.tsx`

Issues:

- Good: Rive companion is dynamically loaded and has static fallback.
- Timer display is strong visually, but quality rating buttons need accessible labels.
- Rating buttons show numbers but not meaning.
- End Session button can be pressed accidentally; destructive action lacks confirmation.
- Companion is decorative but has `aria-label`; okay, but it should not distract screen readers.

Exact fixes:

- Add `aria-label="Rate session quality 1"` etc.
- Add confirm modal or two-step end action.
- Mark companion wrapper as `aria-live="off"` or `aria-hidden` if purely decorative.
- Make autosave timestamp visible, not just copy.

### 5. AI Revision

File:

- `src/features/ai/revision-companion.tsx`

Issues:

- AI failure fallback copy exists, good.
- Message list has no scroll anchoring to newest message.
- Sending state does not show a “thinking” assistant placeholder.
- Chat messages are visually clear but could use role labels for accessibility.

Exact fixes:

- Add `aria-label` to conversation region.
- Auto-scroll to latest message.
- Add pending assistant skeleton after sending.
- Disable mode/subtask switching during an active request.

### 6. Challenge Arena

File:

- `src/features/challenges/challenge-arena.tsx`

Issues:

- Conceptually strong, but risk of feeling like forms/exams if feedback lacks drama.
- Submit button should clearly show evaluating state.
- Failed areas and revision suggestion should be visually separated from generic feedback.

Exact fixes:

- Add `ChallengeResultCard`.
- Add loading/evaluating state.
- Add “Train before retry” CTA linking to Revision.

### 7. Analytics Dashboard

File:

- `src/features/analytics/analytics-dashboard.tsx`

Issues:

- Native charts are good for bundle size.
- Needs clearer empty states when there are no snapshots/sessions.
- Needs mobile chart overflow checks.

Exact fixes:

- Add `ChartEmptyState`.
- Set fixed chart heights and responsive label constraints.
- Add accessible chart summaries as text below visuals.

### 8. Planning Calendar

File:

- `src/features/planning/planner-board.tsx`

Issues:

- Drag-and-drop is not keyboard accessible.
- Mobile drag scheduling is weak.
- Raw HTML date/select inputs are usable but visually plain.

Exact fixes:

- Add “Add to today” and “Schedule” buttons as non-drag alternatives.
- Add keyboard-accessible task scheduling form.
- Add mobile-first agenda view before 7-column calendar.

### 9. Journal

File:

- `src/features/journal/journal-workspace.tsx`

Issues:

- Strong product fit and clean hierarchy.
- Mood select is functional but emotionally flat.
- AI insight generation lacks a clear loading skeleton.

Exact fixes:

- Add segmented mood buttons with labels.
- Add weekly insight loading state.
- Show linked tasks in a more compact mobile list.

### 10. Reports

File:

- `src/features/reports/reports-workspace.tsx`

Issues:

- Clean and simple.
- PDF downloads open new tab; failure state is weak if generation fails.
- No hint that large semester exports may take time.

Exact fixes:

- Add pending state per export button.
- Add error toast/inline error on failed download.
- Disable semester export if no notes/sessions in selected range after API supports count preview.

### 11. Notifications

File:

- `src/features/notifications/notification-center.tsx`

Issues:

- Good empty state and read/unread actions.
- “Email Ready” metric can be misleading because email transport is stubbed.
- Mark all read is disabled correctly.

Exact fixes:

- Show “Email not configured” unless provider env is present.
- Add notification filters: All / Unread / Important.

### 12. Auth Pages

Files:

- `src/features/auth/auth-card.tsx`
- `src/app/(auth)/login/page.tsx`
- `src/app/(auth)/signup/page.tsx`

Issues:

- Clean and consistent.
- Error state exists.
- Password field lacks show/hide toggle.
- No loading skeleton needed, but pending state is present.

Exact fixes:

- Add password visibility toggle.
- Add `autoComplete` attributes.
- Add stronger disabled styling for pending state.

### 13. Onboarding

File:

- `src/features/onboarding/onboarding-form.tsx`

Issues:

- Good question sequence.
- Needs progress indicator.
- Deadline should be optional and clearly skippable.

Exact fixes:

- Add step/progress indicator.
- Add mobile spacing review.
- Add “Skip deadline” microcopy.

### 14. Landing Page

File:

- `src/app/page.tsx`

Issues:

- Needs to ensure first viewport communicates Kairos as mastery/understanding system, not a generic productivity app.
- Should link clearly to login/signup/demo dashboard.

Exact fixes:

- Add clear “Enter dashboard” link when `AUTH_BYPASS=true`.
- Keep hero compact and visual.

### 15. Settings

Status:

- A dedicated Settings screen appears referenced in product scope but is not implemented as a full feature route.

Exact fix:

- Add `/settings` route before beta with:
  - profile
  - theme/reduced motion
  - AI usage preference
  - notification settings
  - export/delete data

## UX Issues

### High Priority

1. **Mobile navigation is incomplete**
   - Users cannot easily move between major areas on phones.
   - Fix: add bottom nav or menu.

2. **Keyboard alternatives missing for drag planning**
   - Drag-only planning hurts accessibility.
   - Fix: add schedule buttons/forms.

3. **Notes autosave confidence could be stronger**
   - The app promises no data loss.
   - Fix: visible save timestamp, local draft recovered banner, retry failed autosave.

4. **AI loading/failure states are uneven**
   - Revision has fallback, but challenge/flashcard/concept flows should match.
   - Fix: shared `AIFallbackNotice`.

5. **Settings route missing**
   - Users need control over notifications, AI, data export, and reduced motion.

### Medium Priority

- Add active nav state.
- Add more semantic region labels.
- Add chart text summaries.
- Add confirmation before ending focus session.
- Add button loading states for PDF export.

### Low Priority

- Add richer mood UI in Journal.
- Add notification filters.
- Add improved empty-state illustrations later.

## Accessibility Issues

Exact fixes:

- Add `aria-label` to rating buttons in `focus-timer.tsx`.
- Add `aria-pressed` to active editor toolbar buttons.
- Add keyboard scheduling alternative in `planner-board.tsx`.
- Add role/label to AI chat conversation region.
- Add visible focus states to all custom buttons.
- Add text summaries for analytics charts.
- Avoid relying on color alone for status badges.

## Mobile Responsiveness

Most screens use responsive grids, but the riskiest mobile screens are:

1. Notes editor
2. Planning calendar
3. Roadmap tree
4. Analytics charts
5. Focus timer controls

Required mobile QA viewports:

- 390 x 844
- 430 x 932
- 768 x 1024
- 1366 x 768

## Loading, Empty, Error, Disabled States

Good:

- Dashboard-level `loading.tsx` and `error.tsx` exist.
- Most feature screens have some empty states.
- Buttons generally use disabled state during pending actions.

Needs improvement:

- Per-component skeletons for AI, notes, reports, charts.
- Consistent inline errors.
- Export/download pending states.
- Autosave retry state.

Suggested reusable components:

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

## Unnecessary Re-Renders And State

Risk areas:

- `notes-workspace.tsx`: editor state and component state are dense in one component.
- `focus-timer.tsx`: timer ticks every second, causing the full component subtree to re-render.
- `planner-board.tsx`: blocks and task arrays update at screen level.

Exact fixes:

- Split timer display into `TimerClock` memoized component.
- Split notes sidebar/editor/toolbar into separate components.
- Memoize planner day columns.
- Keep editor instance isolated from sidebar state.

## Exact File Fix List

1. `src/components/layout/app-shell.tsx`
   - Add mobile nav and active state.

2. `src/features/timer/focus-timer.tsx`
   - Add rating labels, end confirmation, memoized timer display.

3. `src/features/notes/notes-workspace.tsx`
   - Split toolbar/sidebar/editor, improve autosave status, add toolbar active states.

4. `src/features/planning/planner-board.tsx`
   - Add keyboard scheduling alternative and mobile agenda view.

5. `src/features/ai/revision-companion.tsx`
   - Add chat region label, pending assistant skeleton, auto-scroll.

6. `src/features/challenges/challenge-arena.tsx`
   - Add evaluating state and result card.

7. `src/features/analytics/analytics-dashboard.tsx`
   - Add chart empty states and text summaries.

8. `src/features/reports/reports-workspace.tsx`
   - Add export pending/error states.

9. `src/features/auth/auth-card.tsx`
   - Add password visibility toggle and autocomplete.

10. `src/app/(dashboard)/settings/page.tsx`

- Add missing Settings route.

## Final Frontend QA Verdict

Kairos has a strong MVP frontend foundation and a consistent visual language. The product already feels like a learning operating system rather than a task app. The biggest gap is not styling; it is interaction hardening: mobile navigation, keyboard alternatives, autosave confidence, AI fallbacks, and component reuse.

Before beta, prioritize:

1. Mobile nav.
2. Notes/timer reliability UX.
3. Keyboard-accessible planner.
4. Shared loading/error/empty components.
5. Settings page.
6. Playwright mobile/accessibility smoke tests.
