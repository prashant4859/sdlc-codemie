# TP-7 — Implementation plan

## 1) Overview

TP-7 is a frontend-only change in TaskPad to perform client-side trimming/blank validation for the “Add task” flow. When the user attempts to create a task with an empty or whitespace-only title, the UI must show validation feedback and must **not** send `POST /api/tasks`.

This plan is scoped to the TP-7 Jira sub-task. Broader create/list/delete error handling and accessibility semantics are covered by the parent story TP-5 and other gaps/subtasks.

## 2) Scope

### In scope

- Frontend: trim the entered title for validation, block empty/whitespace-only submissions, and avoid calling `fetch('/api/tasks', ...)` for invalid titles.
- Frontend: display a user-visible validation message when input is invalid.
- Tests: update/add Playwright UI tests for empty/whitespace-only title validation (recommended; confirm scope with team).

### Out of scope

- Create API failure handling (HTTP 400/5xx) and “preserve entered title on API failure” (TP-5).
- Task list (`GET /api/tasks`) failure UI and delete failure UI (TP-5).
- Accessibility live-region semantics beyond “visible validation feedback” (TP-5).
- Backend changes (server already validates/trims in `taskpad/server.js`).

## 3) Requirements table

| AC/Req ID | Requirement text (from Jira TP-7) | Planned verification |
|---|---|---|
| R-1 | Trim + block blank/whitespace task titles (no POST) with validation feedback. | Playwright: click Add with `""` and with `"   "`, assert validation feedback and no task added; optionally assert no POST via request interception (see Open questions). |

## 4) Current-state findings (base branch: `main`)

- **EXISTS:** `taskpad/public/app.js` add handler reads raw value and always posts:
  - `const title = document.getElementById('title').value;`
  - then `await fetch('/api/tasks', { method: 'POST', ... })`
  - then clears input and calls `load()` regardless of outcome.
- **EXISTS:** `taskpad/public/index.html` contains the title input, Add button, and list, but no dedicated validation/status container.
- **EXISTS:** `taskpad/server.js` already trims and rejects blank titles with HTTP 400; TP-7 requires client-side prevention (“no POST”).
- **EXISTS:** `taskpad/test/ui/taskpad.ui.spec.js` already includes “expected to fail” tests for empty/whitespace validation.

## 5) Proposal

Implement a minimal client-side validation layer in `taskpad/public/app.js`:

1. Read the input and compute `trimmed = title.trim()`.
2. If `trimmed.length === 0`:
   - render a validation message via a dedicated DOM node (see below),
   - `return` early to ensure **no** API call occurs.
3. If valid:
   - clear any previous validation message,
   - proceed with the existing create flow.

Validation feedback rendering approach:

- Add a small message container near the input in `taskpad/public/index.html` (e.g., `<div id="status"></div>`).
- Update message text using `textContent` (avoid `innerHTML`) to align with TP-5 technical notes about safe rendering.

### Alternatives considered

- **Rely only on server-side validation:** rejected because TP-7 explicitly requires “no POST”.
- **HTML5 `required` attribute only:** does not reliably cover whitespace-only titles without additional logic and is less deterministic for automation.

## 6) Milestones (relative)

- **M1:** Confirm validation message copy and whether the client should send trimmed vs raw title. (resolve open questions)
- **M2:** Implement UI message container + client-side validation in `index.html` + `app.js`.
- **M3:** Update Playwright tests; ensure suite passes reliably.

## 7) Task checklist

**T-01: Add validation/status message container to the UI**
- Description: Add a dedicated DOM element for validation/status messaging (stable selector for tests) near the input/button.
- Files: **EXISTS** `taskpad/public/index.html`
- AC: R-1
- Depends on: none
- Definition of done: Page has a stable element (e.g., `#status`) that can be set/cleared via `textContent`.

**T-02: Implement trim + blank/whitespace-only blocking in the Add handler**
- Description: In `taskpad/public/app.js`, compute trimmed title, block submission when trimmed is empty, set validation message, and return before `fetch`.
- Files: **EXISTS** `taskpad/public/app.js`
- AC: R-1
- Depends on: T-01
- Definition of done: Manual check shows message and no new task appears for invalid input; valid titles still create tasks.

**T-03: Clear validation message when user corrects input / before valid submit**
- Description: Clear previous validation message on input change and/or at start of valid submit.
- Files: **EXISTS** `taskpad/public/app.js`
- AC: R-1
- Depends on: T-02
- Definition of done: No stale validation message persists after user enters a valid title.

**T-04: Update Playwright tests for TP-7 validation**
- Description: Convert the current “expected to fail” tests into passing assertions against the new message container and list behavior.
- Files: **EXISTS** `taskpad/test/ui/taskpad.ui.spec.js`
- AC: R-1
- Depends on: T-01, T-02
- Definition of done: UI tests pass for empty and whitespace-only titles and do not regress existing add/delete UI tests.

## 8) Testing and QA

- **Playwright UI tests:** update `taskpad/test/ui/taskpad.ui.spec.js`:
  - Empty title: click Add → assert validation message visible; assert list count unchanged.
  - Whitespace-only title: same.
  - (Optional) Intercept network and assert no `POST /api/tasks` request is issued on invalid input.
- **Manual smoke:** Use browser devtools Network tab to verify no request occurs when Add is clicked with invalid input.

## 9) Rollout

Not specified in TP-7.

Default: ship as part of the next standard deployment of TaskPad static assets.

## 10) Observability and operations

Not specified in TP-7 (frontend-only).

## 11) Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Validation feedback has no stable selector / wording varies | Flaky UI tests and unclear UX | Add dedicated element (e.g., `#status`) and assert against it. |
| Trimmed vs raw title mismatch | Confusing UX (what user typed vs what is saved) | Default to sending trimmed title (see Open questions) to match `taskpad/server.js` storage. |

## 12) Assumptions

- **ASSUMPTION:** TP-7 allows adding a minimal message container to `taskpad/public/index.html`.
- **ASSUMPTION:** Updating Playwright UI tests is acceptable within TP-7 scope (even though TP-5 owns broader test requirements).

## 13) Open questions

1) Should the client send the trimmed title (`trimmed`) or the raw input value?
- Default: **send `trimmed`** to align with `taskpad/server.js` (which persists trimmed titles).

2) What exact copy should the validation message use?
- Default: match server messages:
  - empty: “Title is required”
  - whitespace-only: “Title cannot be blank”

3) Should Playwright explicitly assert “no POST request happened” via request interception?
- Default: prefer explicit network assertion if feasible; otherwise treat “no list change + validation shown” as proxy and note limitation.

## 14) Traceability

| Req | Covered by tasks | Status |
|---|---|---|
| R-1 | T-01, T-02, T-03, T-04 | COVERED |
