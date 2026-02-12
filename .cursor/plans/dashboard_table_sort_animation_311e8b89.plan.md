---
name: Dashboard Table Sort Animation
overview: Replace the static sort icons in the dashboard all-patients table headers with the shared AnimatedSortIcon component and add per-column transition locking, matching the behavior already working in DataTableCore.
todos:
  - id: wire-animated-sort-icon
    content: Replace static sort icons in table-content.tsx with AnimatedSortIcon, suffixIcon placement, and per-column transition lock
    status: pending
  - id: fix-sort-cycle-desc-first
    content: Update handleSortingChange in all-patients-table.ts to cycle desc-first
    status: pending
  - id: validate-dashboard-sort
    content: Run lint checks on both files and verify no regressions
    status: pending
isProject: false
---

# Dashboard All-Patients Table Sort Animation

## Goal

Wire the dashboard all-patients table to use `AnimatedSortIcon` for smooth sort transitions, matching the behavior already in `DataTableCore`.

## Current State

[table-content.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/dashboard/all-patients-table-section/table-content.tsx) renders sort icons manually with static `CaretUpIcon` / `CaretDownIcon` / `CaretUpDownIcon`, and the sort handler (`handleSortingChange`) starts ascending-first.

[all-patients-table.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/dashboard/all-patients-table.ts) has a custom `handleSortingChange` that cycles `none -> asc -> desc -> none`.

## Changes

### 1. table-content.tsx

- Import `AnimatedSortIcon` from `@/components/common/data-table/animated-sort-icon`.
- Remove `CaretDownIcon`, `CaretUpDownIcon`, `CaretUpIcon` imports (sort-related only; keep `CaretDownIcon`/`CaretUpIcon` if used elsewhere in this file -- they are not).
- Remove `renderSortIcon` function.
- Update `getSortDirection` to return `SortDirection` (`'asc' | 'desc' | false`) instead of `'asc' | 'desc' | 'none'`.
- In `renderSortableHeader`:
  - Create `AnimatedSortIcon` with `direction` and `onTransitionComplete` callback.
  - Pass it as `suffixIcon` on the `Button`.
  - Add per-column transition lock logic (using a `Set<string>` ref + state bump pattern, same as `DataTableCore`).
  - Guard `onClick` to skip if column is locked.

### 2. all-patients-table.ts

- Fix sort cycle to start **descending-first** (matching the global `sortDescFirst = true` convention):
  - `none -> desc -> asc -> none` instead of `none -> asc -> desc -> none`.

## Files

- [table-content.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/dashboard/all-patients-table-section/table-content.tsx)
- [all-patients-table.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/dashboard/all-patients-table.ts)

