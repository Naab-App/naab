---
name: merge-dentists-into-staff
overview: Merge dentist editing into the staff table, remove the standalone dentists table UI, and flatten staff sidebar navigation while preserving backward URL compatibility.
todos:
  - id: staff-enrichment
    content: Enrich staff rows with dentist metadata and add dentist edit triggers in useStaff.
    status: pending
  - id: staff-table-ui
    content: Wire row click + menu/context dentist actions and mount EditDentistDialog in staff table.
    status: pending
  - id: commission-column
    content: Add commission column to staff table with permission-aware rendering.
    status: pending
  - id: dentists-page-retire
    content: Remove dentists table component and replace dentists page with redirect to staff.
    status: pending
  - id: navigation-flatten
    content: Remove staff->dentists sidebar child and clean command palette/breadcrumb dentist page entries.
    status: pending
  - id: verify-regression
    content: Run lint/typecheck and manually validate row click/actions/sidebar/redirect behavior.
    status: pending
isProject: false
---

# Merge Dentists Into Staff Table

## Implementation Strategy

Use the existing dentists dataset already loaded on the staff page to enrich staff rows with dentist metadata (`dentistId`, `commissionRate`, `color`) and drive dentist-only interactions. Keep dentist backend APIs as-is and reuse the existing edit dentist dialog from the dentists module.

```mermaid
flowchart LR
  staffPage["StaffPage"] --> staffList["GET /organizations/staff"]
  staffPage --> dentistsList["GET /dentists"]
  staffList --> staffHook["useStaff"]
  dentistsList --> staffHook
  staffHook --> staffTable["StaffTable"]
  staffTable --> editDentistDialog["EditDentistDialog"]
```



## Files To Change

- Merge dentist behavior into staff hook/table:
  - [C:/Dev/dms/dms-fe/src/hooks/pages/_app/staff.tsx](C:/Dev/dms/dms-fe/src/hooks/pages/_app/staff.tsx)
  - [C:/Dev/dms/dms-fe/src/components/pages/_app/staff/staff-table/staff-table.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/staff/staff-table/staff-table.tsx)
  - [C:/Dev/dms/dms-fe/src/pages/_app/staff.tsx](C:/Dev/dms/dms-fe/src/pages/_app/staff.tsx)
- Reuse existing dentist dialog UI/hook (no rewrite):
  - [C:/Dev/dms/dms-fe/src/components/pages/_app/dentists/dentists-table/edit-dentist-dialog.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/dentists/dentists-table/edit-dentist-dialog.tsx)
  - [C:/Dev/dms/dms-fe/src/hooks/pages/_app/dentists/edit-dentist-dialog.ts](C:/Dev/dms/dms-fe/src/hooks/pages/_app/dentists/edit-dentist-dialog.ts)
- Remove standalone dentists table usage and flatten navigation:
  - [C:/Dev/dms/dms-fe/src/components/pages/_app/dentists/dentists-table/dentists-table.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/dentists/dentists-table/dentists-table.tsx)
  - [C:/Dev/dms/dms-fe/src/pages/_app/dentists.tsx](C:/Dev/dms/dms-fe/src/pages/_app/dentists.tsx)
  - [C:/Dev/dms/dms-fe/src/components/pages/_app/side-bar/navigation-links/navigation-links.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/side-bar/navigation-links/navigation-links.tsx)
  - [C:/Dev/dms/dms-fe/src/constants/core/command-palette.ts](C:/Dev/dms/dms-fe/src/constants/core/command-palette.ts)
  - [C:/Dev/dms/dms-fe/src/hooks/core/command-palette.ts](C:/Dev/dms/dms-fe/src/hooks/core/command-palette.ts)
  - [C:/Dev/dms/dms-fe/src/hooks/core/breadcrumbs.ts](C:/Dev/dms/dms-fe/src/hooks/core/breadcrumbs.ts)
- Optional shared table clickability plumbing (only if needed for UX precision):
  - [C:/Dev/dms/dms-fe/src/components/common/data-table/data-table-page.tsx](C:/Dev/dms/dms-fe/src/components/common/data-table/data-table-page.tsx)

## Detailed Steps

1. In `useStaff`, build a `dentistByUserId` map from `params.dentistsData?.data` and enrich each staff row with dentist metadata.
2. Add a commission column to staff columns (render `%` for dentists, `-` for non-dentists; keep permission visibility aligned with current dentist commission rules).
3. Create dentist edit opener in staff hook using `useEditDentistDialog`, then:
  - row click on dentist rows opens `EditDentistDialog`.
  - row actions include `Edit Dentist` for dentist rows so both three-dots and right-click menus get it automatically.
4. Mount `EditDentistDialog` in `staff-table.tsx` alongside existing staff dialogs.
5. Remove standalone dentists table by deleting `dentists-table.tsx`; convert `/dentists` page to redirect to `/staff?tab=dentist` for backward compatibility.
6. Flatten sidebar `Staff` link (remove `children` dentists entry) and clean command-palette/breadcrumb references so navigation no longer presents dentists as a separate page.
7. Keep backend unchanged unless an unexpected FE type gap appears (existing dentists endpoint already provides commission + color; existing dentist update mutation already supports editing).

## Validation Checklist

- Staff row with dentist profile: click row opens `EditDentistDialog`.
- Same row: `Edit Dentist` appears in three-dots and right-click context menu.
- Non-dentist rows: no dentist edit action.
- Commission column renders correctly for dentists and fallback for others.
- Sidebar shows `Staff` as a single link with no children.
- Visiting `/dentists` lands on staff view without runtime errors.
- `bun run lint` and `bun run tsc` pass for changed files.
- Quick regression on staff edit/delete and dentist update cache refresh behavior.

