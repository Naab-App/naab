# Clinic Expenses Export Design

## Goal

Redefine the `expenses` export so it clearly represents clinic expenses from `/clinic?tab=expenses`, not a developer-oriented or generic financial dump.

The resulting experience must be easy for dentists to understand:

- only users who can read clinic expenses should see clinic-expense export affordances
- the exported file should use pleasant, business-facing labels
- the exported file should surface the most important information first

## Current Problems

1. The backend `expenses` export already pulls clinic expense records, but the generated spreadsheet still looks like an internal data extract with snake_case headers and internal-looking columns.
2. The reports and export UI does not fully align visibility with `expenses:read`.
3. The current front-end default behavior over-emphasizes `expenses` without first checking whether the current user is actually allowed to access clinic expenses.
4. The clinic area and reports area are inconsistent about what "expenses access" means, which creates a confusing experience for staff members.

## Product Decisions

### Meaning Of `expenses`

Within exports, `expenses` means the same clinic expenses that appear in `/clinic?tab=expenses`.

This change does not redefine invoice exports or payment exports. It only makes the clinic-expenses meaning explicit and consistent.

### Dentist-Facing Export Shape

The clinic-expenses export should be one row per expense, not one row per expense item.

Reasoning:

- one row per expense matches the clinic table and the user mental model
- it keeps the sheet compact and readable
- it avoids duplicating totals across many line-item rows

### Visible Copy

Where the reports/export UI refers to the expense export type, it should use copy that makes the meaning obvious.

Preferred copy:

- `Clinic Expenses` in reports/export contexts
- existing clinic-page copy can remain `Expenses`

### Permission Rule

Only users with `PERMISSIONS.EXPENSES_READ` should be able to:

- see the clinic-expenses option inside the reports export dialog
- see clinic-expense report tabs that are specific to this export type
- trigger clinic-expense exports
- see clinic-expense-only tabs inside the clinic area

Users without `PERMISSIONS.EXPENSES_READ` must not see expense-specific UI affordances that they cannot use.

## Export File Design

### Column Order

The clinic-expenses spreadsheet should use this order:

1. `Expense Date`
2. `Total Amount`
3. `Expense Category`
4. `Branch`
5. `Purchased Items`
6. `Number of Items`
7. `Notes`
8. `Expense ID`
9. `Recorded At`
10. `Last Updated`

This order puts the information a dentist is most likely to scan first and moves support/debugging fields toward the end.

### Column Labels

Headers must be business-facing title case labels, not database field names.

Examples:

- `Expense Date` instead of `expense_created_at`
- `Total Amount` instead of `total_amount`
- `Expense Category` instead of `category`
- `Purchased Items` instead of `items_summary`

### Column Values

- `Expense Date`: derived from the expense creation timestamp and shown as the main business date column
- `Total Amount`: plain raw decimal value without currency symbols or locale-specific formatting
- `Expense Category`: mapped using the full export label table below
- `Branch`: branch name when present; otherwise a clear empty-state label such as `No Branch`
- `Purchased Items`: readable summary of attached stock items, for example `Composite Resin (2 x 150)`; empty for non-stock expenses
- `Number of Items`: count of related items, using `0` when there are no related items
- `Notes`: expense notes, preserving useful business context
- `Expense ID`: stable identifier kept near the end for support/debugging
- `Recorded At`: creation timestamp
- `Last Updated`: update timestamp

### Expense Category Labels

The export must use this full mapping:

- `stock_purchase` -> `Stock Purchase`
- `other` -> `Other`

### Date And Time Distinction

`Expense Date` and `Recorded At` are both intentional:

- `Expense Date` is the business-facing date column used for quick scanning and should be rendered as a date-only value
- `Recorded At` keeps the full creation timestamp for support and audit context
- `Last Updated` keeps the full update timestamp

The UI labels and order should make this distinction clear even if the export remains non-localized.

### Date And Time Format

Use a stable non-localized format so CSV and XLSX stay predictable:

- `Expense Date`: `YYYY-MM-DD`
- `Recorded At`: ISO 8601 UTC datetime
- `Last Updated`: ISO 8601 UTC datetime
- filename timestamp: UTC-safe timestamp aligned with the existing export filename behavior

In v1, business-facing export cell values such as `No Branch`, category labels, and purchased-item summaries are intentionally English-only.

### Fields To Remove From The Export

These fields should not appear as top-level columns in the new clinic-expenses export:

- raw snake_case headers
- `branch_id`
- `branch_code`
- `item_count` as a developer-style label

They are either internal, redundant, or not useful enough for a dentist-facing file.

### Formatting Principles

- amounts should stay spreadsheet-friendly so the file can still be sorted and summed easily
- labels should be readable without needing technical knowledge
- categories should never expose raw enum values like `stock_purchase`
- stock item summaries should read naturally instead of looking like raw joined database text

### File Name

Generated files should use a clearer name:

- `clinic-expenses-export-<timestamp>.csv`
- `clinic-expenses-export-<timestamp>.xlsx`

## Frontend Design

### Reports Export Dialog

Files:

- `src/components/dialogts/pages/_app/reports/export-dialog.tsx`
- `src/hooks/pages/_app/reports/export-dialog.ts`

Behavior:

- filter entity-type options by the current user's permissions
- show the clinic-expenses card only when `EXPENSES_READ` is present
- if the dialog receives a default entity type that the user cannot access, pick the first entity type in the fixed supported order `[expenses, invoices]` that the user is allowed to access
- if the user cannot create any currently supported UI export types, the dialog trigger should not be shown

### Reports Page Tabs And Actions

Files:

- `src/hooks/pages/_app/reports/reports-table.tsx`
- `src/pages/_app/reports.tsx`
- `src/hooks/pages/_app/reports/filter-fields.ts`

`src/components/pages/_app/reports/reports-table.tsx` remains a thin wrapper and should not be the primary place for permission logic.

Behavior:

- only render the clinic-expenses reports tab when the user has `EXPENSES_READ`
- keep the reports page readable for existing non-expense export history
- treat export creation separately from export-history visibility, so users are not shown a create action they cannot complete
- update report filter field options so they reflect the visible and supported entity types
- when the user lacks `EXPENSES_READ`, expense export-history rows must remain omitted in both `all` and entity-specific views because the backend already filters them out; the UI should not try to reintroduce or locally preserve them

### Other Entity Types

This change does not alter existing payment-export history behavior:

- payment export jobs that are already supported by the backend should keep their current read/history behavior
- reports permission filtering must not accidentally drop or break payment rows, row actions, or existing `PAYMENTS_READ` access
- this spec does not add a new payments creation flow to the current front-end dialog

### Invalid Tab Fallback

If the URL requests an expense-specific tab that the user does not have permission to access:

- the reports page should fall back to `all`, which remains the canonical safe default
- the UI should not issue requests for a forbidden expense-only tab state

### Clinic Page Consistency

Files:

- `src/hooks/pages/_app/clinic/clinic-tables.tsx`
- `src/components/pages/_app/clinic/clinic-table-section.tsx`

Behavior:

- only show the `/clinic?tab=expenses` tab to users with `EXPENSES_READ`
- if a user manually lands on `tab=expenses` without permission, fall back to the first visible clinic tab using the fixed order `[top-doctors, transactions, expenses]`

This is included because the current clinic tab visibility affects whether the export visibility feels correct and trustworthy.

### Copy Updates

Files likely involved:

- `src/integrations/i18n/locales/en.json`
- `src/integrations/i18n/locales/ar.json`

Changes:

- clarify expense-export wording in reports/export contexts so it reads as clinic expenses
- keep the wording short enough for tabs, buttons, and cards

## Backend Design

### Export Worker

File:

- `naab-be/src/lib/exports/worker.ts`

Changes:

- keep `buildExpensesDataset()` as the clinic-expenses dataset builder
- replace internal column headers with business-facing headers
- reorder columns to match the approved dentist-facing order
- map category values to readable labels
- generate a more readable `Purchased Items` summary
- rename the generated file to `clinic-expenses-export-...`

### What Should Not Change

- export job schema
- export permission enforcement in routes
- invoice export behavior
- payment export behavior

The backend already enforces `EXPENSES_READ` correctly for expense exports. This design keeps that enforcement and improves presentation.

## Error Handling

- users without `EXPENSES_READ` should never be invited into an expense-export flow from the UI
- direct URL access to forbidden expense tabs should recover cleanly instead of leaving the page in a broken or misleading state
- if a clinic-expense export job completes successfully, download behavior should remain unchanged
- if export generation fails, existing failure and cancellation toasts should remain intact

## Testing And Verification

### Frontend

Verify these scenarios:

1. User with `PERMISSIONS.EXPENSES_READ` and `PERMISSIONS.INVOICES_READ`
   - sees `Clinic Expenses` and `Invoices` in the export dialog
   - sees the clinic-expense tab where applicable
2. User with `PERMISSIONS.INVOICES_READ` but without `PERMISSIONS.EXPENSES_READ`
   - does not see clinic-expense options in the export dialog
   - does not see clinic-expense tabs
   - landing on an expense tab URL falls back safely
3. User with `PERMISSIONS.EXPENSES_READ` but without invoice access
   - sees clinic-expense export affordances only
4. User with existing export history but no creatable supported export type
   - can still view allowed history states without seeing a misleading create action

### Backend

Verify these scenarios:

1. Clinic-expenses CSV export produces dentist-facing headers in the approved order
2. Clinic-expenses XLSX export produces the same logical columns and order
3. Category labels are human-readable
4. File name uses `clinic-expenses-export-...`
5. Expense exports still honor branch and duration filters

## Non-Goals

- redesigning the full reports feature
- introducing per-locale translated export headers
- changing payment export UX beyond what is required to avoid regressions
- changing export-job storage structure
- changing invoice export columns

## Implementation Notes

- prefer small, targeted changes over broad refactors
- centralize the permission-to-entity-type filtering logic if doing so reduces repeated checks
- keep existing backend permission enforcement as the source of truth, while making the UI match it
- preserve spreadsheet usability while improving readability

## Approval State

Approved in chat before writing this spec:

- `expenses` export means clinic expenses
- expense export UI must only be visible to users who can access clinic expenses
- spreadsheet headers must be pleasant and understandable, not database-style
- important business fields must appear first
