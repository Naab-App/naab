---
name: global table filters
overview: Roll out the advanced-filters UI to all table surfaces by default, using shared derivation in table infrastructure and targeted overrides for complex columns. Keep current patients/stock behavior while enabling the same experience for remaining tables.
todos:
  - id: add-derivation-utility
    content: Add shared deriveFilterFields utility with safe defaults and column meta overrides.
    status: pending
  - id: wire-datatable-page-default
    content: Update DataTablePage to use resolvedFilterFields instead of requiring explicit filterFields.
    status: pending
  - id: add-complex-overrides
    content: Provide explicit filter fields or opt-outs for complex object/nested accessor tables (starting with sales/invoice cases).
    status: pending
  - id: integrate-direct-core-pages
    content: Add advanced filter state + trigger to direct DataTableCore pages (patient invoices, sales section, treasury, clinic).
    status: pending
  - id: validate-rollout
    content: Run lint and smoke-check all table pages for filter visibility, apply behavior, and RTL/mobile layout consistency.
    status: pending
isProject: false
---

# Global Advanced Filters Rollout

## Scope and Assumptions

- Treat "all tables" as all tables powered by `DataTablePage` plus direct `DataTableCore` screens currently in use.
- Default strategy: auto-derive filter fields from table columns when `filterFields` are not explicitly provided.
- Keep explicit `filterFields` (already used by patients/stock) as highest-priority overrides.

## Current Integration Gap

- Advanced filters are currently gated by explicit fields in `[dms-fe/src/components/common/data-table/data-table-page.tsx](dms-fe/src/components/common/data-table/data-table-page.tsx)`:

```119:129:dms-fe/src/components/common/data-table/data-table-page.tsx
if (!advancedFilters.isActive || !props.filterFields?.length) {
  return rawTableData;
}
return advancedFilters.filterData(rawTableData);
```

```277:279:dms-fe/src/components/common/data-table/data-table-page.tsx
advancedFilters={
  props.filterFields?.length ? advancedFilters : undefined
}
```

- Only patients/stock define `filterFields` today; other DataTablePage tables don’t, so trigger/UI is absent.

## Implementation Plan

### 1) Add shared filter-field derivation utility

- Create a utility in common table layer (e.g. `dms-fe/src/components/common/data-table/advanced-filters/derive-filter-fields.ts`) that builds `FilterFieldDefinition[]` from columns + sample row data.
- Derivation rules:
  - Ignore `actions` and non-filterable columns.
  - Prefer `accessorKey` for field id; fallback to `id`.
  - Use string header labels when available; fallback to humanized id.
  - Infer type (`string|number|boolean`) from first non-null sample values; support enum only when explicit options are provided.
- Add optional column `meta` overrides for edge cases (`filterable`, `filterType`, `filterLabel`, `filterOptions`).

### 2) Enable filters by default in DataTablePage

- In `[dms-fe/src/components/common/data-table/data-table-page.tsx](dms-fe/src/components/common/data-table/data-table-page.tsx)`:
  - Compute `resolvedFilterFields = props.filterFields ?? deriveFilterFields(...)`.
  - Use `resolvedFilterFields` for `useAdvancedFilters`, filtered data, and action-bar trigger visibility.
  - Keep existing explicit `filterFields` behavior unchanged.

### 3) Handle known complex tables with explicit overrides

- For table datasets with object/nested accessors (not safe for auto inference), add explicit `filterFields` in owning hooks/components, or mark columns non-filterable via meta.
- Start with sales/invoice-related definitions where accessors include object-valued fields.

### 4) Extend direct DataTableCore screens

- Integrate the same advanced-filter state into direct `DataTableCore` pages:
  - `[dms-fe/src/components/pages/_app/patient-detail/tab-invoices.tsx](dms-fe/src/components/pages/_app/patient-detail/tab-invoices.tsx)`
  - `[dms-fe/src/components/pages/_app/sales/sales-table-section/sales-table-section.tsx](dms-fe/src/components/pages/_app/sales/sales-table-section/sales-table-section.tsx)`
  - `[dms-fe/src/components/pages/_app/treasury/treasury-table-section.tsx](dms-fe/src/components/pages/_app/treasury/treasury-table-section.tsx)`
  - `[dms-fe/src/components/pages/_app/clinic/clinic-table-section.tsx](dms-fe/src/components/pages/_app/clinic/clinic-table-section.tsx)`
- Reuse `DataTableActionBar` advanced-filter trigger where action bars already exist; add minimal action-bar surface where missing.

### 5) Verification pass

- Confirm trigger appears on all target tables.
- Confirm apply-only behavior and badge counts are correct.
- Validate no broken filtering on object/nested columns (excluded or explicitly configured).
- Lint and smoke-test table screens for layout regressions (RTL and mobile included).

## Data Flow (target)

```mermaid
flowchart LR
  columns[ColumnsAndData] --> derive[DeriveResolvedFilterFields]
  derive --> adv[useAdvancedFiltersDraftApply]
  adv --> actionBar[DataTableActionBarTrigger]
  adv --> filtered[filterDataOnAppliedRules]
  filtered --> tableHook[useDataTable]
  tableHook --> core[DataTableCoreRender]
```



