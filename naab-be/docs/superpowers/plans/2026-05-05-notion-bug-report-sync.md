# Notion Bug Report Sync Implementation Plan

**Goal:** Every Convex bug report created from a session recording should asynchronously create a Notion bug tracker page with a stable link back to `/session-replay/:bugReportId`.

**Current flow:** The frontend records rrweb events in `naab-fe/src/hooks/core/session-recording.ts`, uploads the replay JSON to Convex storage, calls `api.bugReports.create`, then builds the replay URL as `${window.location.origin}/session-replay/${data.id}` for the success toast. The backend writes the durable bug report in `convex/bugReports.ts`; the replay page reads `bugReports.get`, `bugReports.listReplayBookmarks`, and `bugReports.getReplayUrl`.

**Convex architecture:** Keep `bugReports.create` transactional and fast. After the report row is inserted, schedule an internal Convex action with `ctx.scheduler.runAfter(0, internal.internal.bugReports.syncBugReportToNotion, { bugReportId })`. The internal action performs the Notion HTTP call and writes sync status back through internal mutations.

**Notion database verified:** `Bug Tracker Naab Project` at `78fc078e-85cd-821d-82df-816beb81d1d9` is readable and queryable with the provided integration token. Current properties are `Title`, `Status`, `Priority`, `Environment`, `Reported Date`, `Tags`, `Assigned Developer`, `QA Reviewer`, `Created by`, `Resolved Date`, generated `Bug ID`, and generated `Created time`.

**Important schema gap:** The database currently has no URL property for replay links and no stable Convex ID property for idempotency. The first version can put the replay link in the page body, but the recommended implementation should add `Replay URL` and `Convex Bug Report ID` properties before enabling production sync.

---

## Environment

Add these Convex environment variables in every deployment that should sync bug reports:

```bash
bunx convex env set NAAB_PUBLIC_APP_URL "https://<frontend-domain>"
bunx convex env set NOTION_BUG_REPORTS_ENABLED "true"
bunx convex env set NOTION_BUG_REPORTS_TOKEN "<notion-integration-token>"
bunx convex env set NOTION_BUG_REPORTS_DATABASE_ID "78fc078e85cd821d82df816beb81d1d9"
bunx convex env set NOTION_BUG_REPORTS_DEFAULT_STATUS "Backlog"
bunx convex env set NOTION_BUG_REPORTS_DEFAULT_PRIORITY "P2 (Medium)"
bunx convex env set NOTION_BUG_REPORTS_DEFAULT_ENVIRONMENT "Production"
```

Local `.env.local` should contain the same keys, then run:

```bash
bun run env:sync
```

Do not expose `NOTION_BUG_REPORTS_TOKEN` in the frontend. It belongs only in Convex deployment env vars.

---

## Notion property mapping

Use the current database properties as follows:

| Notion property | Type | Value |
| --- | --- | --- |
| `Title` | title | Bug report title from Convex |
| `Status` | status | `NOTION_BUG_REPORTS_DEFAULT_STATUS`, default `Backlog` |
| `Priority` | select | `NOTION_BUG_REPORTS_DEFAULT_PRIORITY`, default `P2 (Medium)` |
| `Environment` | multi_select | `NOTION_BUG_REPORTS_DEFAULT_ENVIRONMENT`, default derived from app URL when possible |
| `Reported Date` | date | Convex `createdAt` as ISO date/time |
| `Replay URL` | url, new | `${NAAB_PUBLIC_APP_URL}/session-replay/${bugReportId}` |
| `Convex Bug Report ID` | rich_text, new | Convex bug report document id |
| `Current URL` | url, optional new | `currentUrl` |
| `QA Reviewer` | people | Notion user matched by `reportedByEmail`, with exact reporter-name fallback |

Leave Notion `people` fields blank unless we later add an app-user-to-Notion-user mapping table. The Notion API cannot infer the right Notion person from the app user.

Page body should include:

- Replay link.
- Current app URL where the report was recorded.
- Reporter name and email.
- Clinic id and, if loaded, clinic name.
- Recorded at, duration, event count, replay file size, user agent.
- User description.
- Sanitized metadata JSON in a code block when present.

---

## Implementation Tasks

### Task 1: Add Notion sync state to Convex schema

Modify `convex/schema.ts` `bugReports` table:

- Add `notionSyncStatus`: union of `pending`, `syncing`, `synced`, `failed`, `skipped`.
- Add optional `notionPageId`, `notionPageUrl`, `notionSyncedAt`, `notionLastAttemptAt`, `notionSyncAttempts`, `notionSyncError`.
- Add an index if admin filtering is needed later, e.g. `by_notion_sync_status`.

Default new rows to `pending` when `NOTION_BUG_REPORTS_ENABLED=true`; otherwise `skipped`.

### Task 2: Add a Notion payload builder

Create `convex/model/bugReports/notion.ts` with pure helpers:

- `getRequiredNotionEnv()` validates env names and returns enabled/token/database/defaults/app URL.
- `buildReplayPageUrl(baseUrl, bugReportId)` normalizes slashes and produces the app route link.
- `buildNotionBugReportPagePayload(report, clinicName, env)` returns the exact JSON body for `POST /v1/pages`.
- `buildNotionErrorMessage(error)` returns a short non-secret error message.

Keep this file pure enough to test without real Notion calls.

### Task 3: Add internal sync workflow

Create `convex/internal/bugReports.ts`:

- `getNotionSyncPayload` internal query loads the bug report, clinic name, and current sync state.
- `markNotionSyncing` internal mutation increments attempts and stores `notionLastAttemptAt`.
- `markNotionSyncSuccess` internal mutation stores Notion page id, page URL, `syncedAt`, and clears errors.
- `markNotionSyncFailure` internal mutation stores a redacted error, switches to `failed`, and schedules retry when attempts remain.
- `syncBugReportToNotion` internal action checks env, skips disabled deployments, calls Notion, then records success/failure.

Use `fetch` from the Convex action runtime. Do not use a public action because clients should never be able to trigger arbitrary Notion writes.

### Task 4: Schedule sync from `bugReports.create`

In `convex/bugReports.ts`:

- Import `internal`.
- Set initial sync fields on insert.
- After insert and readback, schedule `internal.internal.bugReports.syncBugReportToNotion`.
- Return the existing DTO shape unchanged unless the UI needs sync status.

This preserves the current frontend behavior: the user gets the success toast immediately after Convex persists the report, while Notion sync happens in the background.

### Task 5: Add idempotency

After adding `Convex Bug Report ID` to Notion:

- Before creating a page, query the Notion database for an existing row whose `Convex Bug Report ID` equals the report id.
- If found, patch Convex with the existing page id/url and do not create a duplicate.
- If not found, create the page.

This protects against action retries and partial failures after the Notion page was created.

### Task 6: Retries and failure behavior

Use bounded retries because Convex actions with side effects are not automatically retried:

- Attempt 1 immediately.
- Attempt 2 after 1 minute.
- Attempt 3 after 5 minutes.
- Attempt 4 after 30 minutes.
- Attempt 5 after 2 hours.

Never fail `bugReports.create` because Notion is down. The source of truth remains Convex; failed rows can be inspected and manually requeued with an internal mutation if needed.

### Task 7: Tests

Add focused tests in `tests/bug-reports.test.ts` and a new helper test for Notion payloads:

- Creating a bug report initializes Notion sync state and schedules background sync.
- Missing/disabled Notion env marks the row `skipped` without throwing.
- Payload builder maps the verified Notion schema correctly.
- Success mutation stores `notionPageId`, `notionPageUrl`, and `notionSyncedAt`.
- Failure mutation increments attempts, redacts token-bearing errors, and leaves the original report intact.

Do not call the real Notion API from unit tests. Use pure payload tests plus direct internal mutation/action tests with env disabled.

### Task 8: Verification and rollout

1. Add the new Notion properties or confirm the body-only fallback.
2. Set Convex env vars in dev.
3. Run `bun run env:sync`.
4. Run `bun run test`.
5. Run `bun run codegen`.
6. Create one manual bug report in dev and verify a Notion page appears with the replay link.
7. Set production Convex env vars.
8. Deploy backend, then submit a production smoke-test report.

---

## Security Notes

- Store only the app replay URL in Notion, not the raw Convex storage URL.
- The existing replay route is public in `naab-fe/src/constants/core/route-config.ts`; if replay recordings can contain patient or clinic PII, gate `/session-replay/:id` behind admin/super-admin auth before sharing links broadly in Notion.
- Redact Notion tokens from logs and stored sync errors.
- Keep Notion sync best-effort. Convex remains the source of truth for bug reports and replay storage.
