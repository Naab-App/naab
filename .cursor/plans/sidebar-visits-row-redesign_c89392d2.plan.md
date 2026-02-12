---
name: sidebar-visits-row-redesign
overview: Refactor the visit card details in the teeth-diagram sidebar into single-value rows while preserving existing interactive behavior and keeping the bottom invoice/total section unchanged.
todos:
  - id: inspect-visitcard-layout
    content: Map current VisitCard sections to new one-row-per-field structure without changing bottom section behavior.
    status: pending
  - id: refactor-rows
    content: Implement 4 vertical title/value rows (Date, Dentist, Stock used, Treatments used) with existing interactions preserved.
    status: pending
  - id: add-counts-duration
    content: Add derived display values for date/time+duration, total stock units, and treatment count with locale-safe formatting.
    status: pending
  - id: update-i18n-keys
    content: Add required row-label/value localization keys in en.json and ar.json.
    status: pending
  - id: verify-layout-behavior
    content: Check desktop/mobile rendering and interaction parity, then run lints on edited files.
    status: pending
isProject: false
---

# Sidebar Visits Row Redesign

## Goal

Restructure each visit card in `[C:/Dev/dms/dms-fe/src/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits.tsx](C:/Dev/dms/dms-fe/src/components/pages/_app/patient-detail/tab-teeth-diagram/sidebar-visits.tsx)` so the top/middle area is a vertical list of single-purpose rows, each with `title -> value`, while preserving current actions/popovers and keeping the bottom status/price section exactly as-is.

## Rows to implement

- **Date** row: show date + time + duration in the value area.
- **Dentist** row: show dentist name in the value area.
- **Stock used** row: keep current stock picker popover behavior; show total stock units (sum of quantities) in the value area.
- **Treatments used** row: keep current treatments popover behavior; show treatment count in the value area.

## Implementation approach

- In `VisitCard`, replace the two horizontal button groups (`date+dentiest` and `stock+treatments`) with a single vertical stack (`space-y-`*) of row components.
- Each row will be rendered as a full-width interactive control (button/popover trigger) with:
  - left side: row label (title)
  - right side: row value text (plus optional indicator icon/dot if already used)
- Preserve event handling (`stopPropagation`, keyboard behavior, lock tooltips) so selecting/opening rows behaves the same as today.
- Preserve `DateTimePicker` mounting and trigger flow; only move where the trigger is visually placed.

## Data/value formatting details

- Reuse existing utilities from `@/utils/common` for locale-safe display:
  - `formatDateTime(locale, visit.scheduledAt)` for date/time text.
  - `formatDurationHumanReadable(minutes, locale)` for duration text.
- Compute `stockUnitsUsed` as `props.stockItems.reduce((sum, item) => sum + item.quantity, 0)`.
- Compute `treatmentsUsedCount` as `visit.toothTreatments.length`.
- Keep existing fallbacks (`notScheduled`, unknown dentist) and lock behavior unchanged.

## i18n updates

Add row-label/value helper keys to both locale files:

- `[C:/Dev/dms/dms-fe/src/integrations/i18n/locales/en.json](C:/Dev/dms/dms-fe/src/integrations/i18n/locales/en.json)`
- `[C:/Dev/dms/dms-fe/src/integrations/i18n/locales/ar.json](C:/Dev/dms/dms-fe/src/integrations/i18n/locales/ar.json)`

Planned keys (under `teethDiagram`):

- `visitRows.date`
- `visitRows.dentist`
- `visitRows.stockUsed`
- `visitRows.treatmentsUsed`
- Optional value templates for counts/duration composition if needed (to avoid hardcoded punctuation/order per locale).

## Validation

- Verify row layout in desktop and mobile sheet views.
- Confirm all interactions still work:
  - date picker opens and updates `scheduledAt/endTime`
  - dentist selector popover updates `dentistId`
  - stock picker popover still supports add/remove/search/infinite list
  - treatments popover still lists treatments
- Confirm bottom status badge / pay invoice button / total price block remains unchanged.
- Run lint diagnostics for touched files and resolve any introduced issues.

