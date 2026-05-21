# deep-parallel-analysis

When this command is used, the user must supply:

1. **Folder** — Repo-relative path (or `@` mention) to analyze or modify.
2. **Task** — What each file agent should do (e.g. refactor to match patterns, audit error handling, summarize responsibilities, flag dead code).
3. **Parallelism (optional)** — Max agents running at once (`X`). Default: **8**. If omitted, use 8.

If **folder** or **task** is missing, ask for them and stop.

---

## 1. Discover files

- List every **source file** under the folder recursively.
- Include common code extensions for the repo (e.g. `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.css` when relevant).
- **Exclude**: `node_modules`, `.git`, `dist`, `build`, `.next`, coverage output, lockfiles, generated artifacts, and binary/media files unless the task explicitly needs them.
- If the folder is empty or has no eligible files, say so and stop.

Record the file list (path + count) before dispatching.

---

## 2. Plan parallel work

- Assign **one file per agent** — each agent owns exactly one file for the user’s task.
- Run at most **X agents in parallel** at a time. If there are more files than X, finish one wave before starting the next (same X cap).
- Prefer `subagent_type="generalPurpose"` unless the task clearly fits a specialized agent (e.g. `explore` for read-only audits, `error-safety-auditor` for API/error passes).
- Use `run_in_background: true` when the user is in multitask mode or when file count is large; otherwise run waves in the foreground.

**Do not** assign the same file to two agents. **Do not** exceed X concurrent Task invocations in a single message.

---

## 3. Per-file agent prompt (required shape)

Every subagent prompt must be self-contained (no chat history). Include:

```markdown
Folder: <folder path>
File: <full repo-relative path>
User task: <verbatim task from user>

Instructions:
1. Open and read ONLY this file (and imports/references only if needed for the task).
2. Perform the user task on this file scope.
3. Respect project rules: minimal diff, match existing patterns, no `any`, no new `aria-*` in first-party FE code, no new FE automated tests unless the user explicitly overrides.
4. If the task implies edits: change only this file unless a tiny cross-file fix is strictly required — then note it in the summary instead of editing silently elsewhere.
5. Return a short structured summary:
   - **File**: path
   - **Status**: done | blocked | no-op
   - **Summary**: 2–5 sentences of what you found or changed
   - **Changes**: bullet list of edits (or "none")
   - **Risks / follow-ups**: anything the parent should handle (conflicts, shared types, missing i18n, etc.)
```

Dispatch all agents in a wave with **one Task tool call per file** in the same assistant turn (up to X calls).

---

## 4. Integrate results

After each wave (or when background agents complete):

1. Collect every subagent summary.
2. **De-duplicate** and flag conflicting recommendations across files.
3. If agents edited files, skim for overlap (same exports, shared types, duplicate helpers) and fix or report conflicts.
4. Run lightweight verification when edits were made (e.g. `tsc`/lint scoped to touched areas if the project supports it).
5. Present the user a **concise rollup**:
   - Total files processed / skipped / blocked
   - Table or bullet list: file → status → one-line outcome
   - Cross-cutting findings and recommended next steps (single follow-up pass, PR split, etc.)

Keep the final reply scannable; put per-file detail in collapsible sections or a compact table, not long prose per file.

---

## 5. When to narrow scope

Stop and ask the user before dispatching if:

- File count is very large (>50) — confirm subset, glob filter, or higher X.
- The task requires **one shared refactor** across all files (single design pass beats N conflicting edits).
- Many files would edit the **same shared module** — switch to a coordinator plan instead of blind parallel edits.

For **read-only** analysis, parallel per-file agents are always preferred. For **refactors**, prefer parallel only when changes are local to each file; otherwise propose a phased plan.

---

This command will be available in chat with `/deep-parallel-analysis`.
