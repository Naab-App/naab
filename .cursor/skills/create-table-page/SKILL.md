---
name: create-table-page
description: Create a new data table page with all required layers (route, schema, page, hook, table component, translations). Use when adding a new table/list page, creating an entity listing page, or when the user asks to build a page that shows data in a table format with tabs, filters, pagination, and actions.
---

# Create Table Page

A table page is a full-page data table with tabs, search, filters, pagination, and actions. Every table page in this project follows a strict 5-layer architecture.

## Architecture Overview

Every table page consists of exactly these 5 files (+ translations):

| # | Layer | Path | Purpose |
|---|-------|------|---------|
| 1 | Route | `src/routes/_app/{entity}.tsx` | Route definition, loader, search validation |
| 2 | Search Schema | `src/schemas/routes/_app/{entity}.ts` | Zod schema for URL search params |
| 3 | Page | `src/pages/_app/{entity}.tsx` | Server pagination, API calls, state management |
| 4 | Hook | `src/hooks/pages/_app/{entity}.tsx` | Columns, tabs, labels, actions, data mapping |
| 5 | Table Component | `src/components/pages/_app/{entity}/{entity}-table/{entity}-table.tsx` | Renders DataTablePage + dialogs |
| 6 | Translations | `src/integrations/i18n/locales/{ar,en}.json` | All labels, columns, tabs, plurals |

The hook also needs a barrel export at `src/hooks/pages/_app/{entity}/index.ts`.

## Step-by-Step Creation

Copy this checklist and track progress:

```
Task Progress:
- [ ] Step 1: Define entity details (name, columns, icon, tabs)
- [ ] Step 2: Add translations (en.json + ar.json)
- [ ] Step 3: Create search schema
- [ ] Step 4: Create the hook
- [ ] Step 5: Create the table component
- [ ] Step 6: Create the page component
- [ ] Step 7: Create the route
- [ ] Step 8: Create hook barrel export
```

### Step 1: Define Entity Details

Before writing code, determine:
- **Entity name** (singular/plural, e.g. `patient`/`patients`)
- **Table columns** and their types
- **Icon** from `@phosphor-icons/react` that matches the entity semantically
- **Tab filters** (usually `all`, `active`, `inactive`)
- **Permissions** from `@/constants/core/permissions`
- **Convex data module** from `@/lib/convex/data/{entity}`

Icon examples from existing tables for reference:
- Patients: `StethoscopeIcon`, Stock: `PackageIcon`, Branches: `BuildingsIcon`
- Dentists: `UserIcon`, Staff: `IdentificationBadgeIcon`, Treatments: `PillIcon`
- Allergies: `WarningDiamondIcon`, Reports: `FileArrowDownIcon`, Sales: `ReceiptIcon`

### Step 2: Translations (CRITICAL)

This is the most important step. Both `entriesKey` and `documentsKey` use **raw i18n keys** (not translated values) that get resolved with `{ count }` for pluralization.

**English** uses `_one` / `_other`:

```json
"{entity}": {
  "columns": { ... },
  "tabs": {
    "all": "All {Entity Plural}",
    "active": "Active",
    "inactive": "Inactive"
  },
  "status": {
    "active": "Active",
    "inactive": "Inactive"
  },
  "action": {
    "add{Entity}": "Add {Entity}"
  },
  "labels": {
    "entries_one": "{singular}",
    "entries_other": "{plural}",
    "documents_one": "{{count}} {singular}",
    "documents_other": "{{count}} {plural}",
    "previous": "Previous",
    "next": "Next",
    "emptyMessage": "No {plural} found.",
    "emptyDescription": "Try adjusting your search or filters to find what you're looking for.",
    "searchPlaceholder": "Search {plural}..."
  }
}
```

**Arabic** uses full 6-form pluralization (`_zero`, `_one`, `_two`, `_few`, `_many`, `_other`):

```json
"{entity}": {
  "labels": {
    "entries_zero": "{ar_singular}",
    "entries_one": "{ar_singular}",
    "entries_two": "{ar_dual}",
    "entries_few": "{ar_plural}",
    "entries_many": "{ar_accusative}",
    "entries_other": "{ar_singular}",
    "documents_zero": "{{count}} {ar_plural}",
    "documents_one": "{{count}} {ar_singular}",
    "documents_two": "{{count}} {ar_plural}",
    "documents_few": "{{count}} {ar_plural}",
    "documents_many": "{{count}} {ar_singular}",
    "documents_other": "{{count}} {ar_singular}",
    "previous": "السابق",
    "next": "التالي",
    "emptyMessage": "لم يتم العثور على {ar_plural}.",
    "emptyDescription": "جرب تعديل فلاتر البحث للعثور على ما تبحث عنه.",
    "searchPlaceholder": "البحث في {ar_plural}..."
  }
}
```

For detailed Arabic pluralization examples, see [reference.md](reference.md).

### Step 3: Search Schema

File: `src/schemas/routes/_app/{entity}.ts`

```typescript
import { z } from 'zod';

export const {entity}SearchSchema = z.object({
  tab: z.enum(['all', 'active', 'inactive']).optional()
});

export type {Entity}Search = z.infer<typeof {entity}SearchSchema>;
```

### Step 4: Hook

File: `src/hooks/pages/_app/{entity}.tsx`

The hook is the core of the table page. It must return this exact shape:

```typescript
return {
  columns,          // ColumnDef<Entity>[]
  data,             // Entity[]
  tabs,             // DataTableTabsConfig<Entity>
  action,           // DataTableAction | null
  labels,           // labels object (see below)
  filterFields,     // FilterFieldDefinition[] (optional)
  isFetching,       // boolean
  tabFilter,        // string (from URL search params)
  handleTabFilterChange,  // (value: string) => void
  handleRowClick,   // ((row: Entity) => void) | undefined
  onSearchChange,   // from params
  onSortingChange,  // from params
  initialSorting,   // from params
  serverPagination, // from params
  // ...dialog hooks
};
```

**Labels object** (entriesKey and documentsKey are RAW keys, not t()-wrapped):

```typescript
const labels = {
  allTabLabel: t('{entity}.tabs.all'),
  entriesKey: '{entity}.labels.entries',      // RAW key
  documentsKey: '{entity}.labels.documents',  // RAW key
  entriesIcon: YourIcon,
  previousLabel: t('{entity}.labels.previous'),
  nextLabel: t('{entity}.labels.next'),
  emptyTitle: t('{entity}.labels.emptyMessage'),
  emptyDescription: t('{entity}.labels.emptyDescription'),
  emptyIcon: YourIcon,
  searchPlaceholder: t('{entity}.labels.searchPlaceholder'),
};
```

**Key imports:**

```typescript
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type { DataTableAction, DataTableTabsConfig } from '@/@types/common/data-table';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
```

**Tab filter via URL** (use router navigation, not local state):

```typescript
const { tab } = useSearch({ from: '/_app/{entity}' });
const tabFilter = tab ?? 'all';

const handleTabFilterChange = (value: string) => {
  navigate({ to: '/{entity}', search: (prev) => ({ ...prev, tab: value }) });
};

// Sync default tab to URL on mount
useEffect(() => {
  if (tab) return;
  navigate({
    to: '/{entity}',
    search: (prev) => ({ ...prev, tab: 'all' }),
    replace: true
  });
}, [navigate, tab]);
```

**Export the hook type:**

```typescript
export type {Entity}Hook = ReturnType<typeof use{Entity}>;
```

### Step 5: Table Component

File: `src/components/pages/_app/{entity}/{entity}-table/{entity}-table.tsx`

```typescript
import { DataTablePage } from '@/components/common/data-table';
import type { {Entity}Hook } from '@/hooks/pages/_app/{entity}';

interface {Entity}TableProps {
  {entity}: {Entity}Hook;
  onTabPrefetch?: (
    value: Parameters<{Entity}Hook['handleTabFilterChange']>[0]
  ) => Promise<void>;
}

export function {Entity}Table(props: {Entity}TableProps) {
  return (
    <>
      <DataTablePage
        tableId="{entity}"
        columns={props.{entity}.columns}
        data={props.{entity}.data}
        isFetching={props.{entity}.isFetching}
        tabs={props.{entity}.tabs}
        action={props.{entity}.action ?? undefined}
        labels={props.{entity}.labels}
        tabFilter={props.{entity}.tabFilter}
        onTabFilterChange={props.{entity}.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.{entity}.handleRowClick}
        onSearchChange={props.{entity}.onSearchChange}
        onSortingChange={props.{entity}.onSortingChange}
        initialSorting={props.{entity}.initialSorting}
        serverPagination={props.{entity}.serverPagination}
      />
      {/* Render dialogs here (add, edit, delete) */}
    </>
  );
}
```

### Step 6: Page Component

File: `src/pages/_app/{entity}.tsx`

The page handles all server-side state: pagination, search, sorting, API calls.

```typescript
import { PageLayout } from '@/components/common/page-layout';
import { createEmptyPaginatedResponse } from '@/hooks/common/resolved-paginated-query-data';
import { buildQueryParams, getSortingParams, usePermissions } from '@/hooks/common';

export function {Entity}Page() {
  // 1. State: search, sorting, page, pageSize
  // 2. Tab from URL search params
  // 3. Permission check
  // 4. Build query params from tab + search + sorting
  // 5. API query with buildQueryParams()
  // 6. Handlers: handleSearchChange, handleSortingChange, handlePageChange, handlePageSizeChange
  // 7. prefetchTabData using queryClient.ensureQueryData
  // 8. Call the hook with data + serverPagination config
  // 9. Render: <PageLayout><{Entity}Table /></PageLayout>
}
```

The `serverPagination` config always follows this shape:

```typescript
serverPagination: {
  page,
  pageSize,
  total: data?.meta?.total,
  onPageChange: handlePageChange,
  onPageSizeChange: handlePageSizeChange
}
```

### Step 7: Route

File: `src/routes/_app/{entity}.tsx`

```typescript
import { createFileRoute } from '@tanstack/react-router';
import { queries as {entity}Queries } from '@/lib/convex/data/{entity}';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { {Entity}Page } from '@/pages/_app/{entity}';
import { {entity}SearchSchema } from '@/schemas/routes/_app/{entity}';
import { withRouteErrorHandling } from '@/utils/common';

export const Route = createFileRoute('/_app/{entity}')({
  loader: withRouteErrorHandling(async () => {
    await queryClient.ensureQueryData(
      {entity}Queries.list({ page: 1, limit: 10 })
    );
  }),
  component: {Entity}Page,
  validateSearch: {entity}SearchSchema
});
```

### Step 8: Hook Barrel Export

File: `src/hooks/pages/_app/{entity}/index.ts`

```typescript
export type { {Entity}Hook } from '../{entity}.tsx';
export { use{Entity} } from '../{entity}.tsx';
```

Add dialog hook exports as needed.

## Common Patterns

### Columns with Actions

If the entity supports editing, add an actions column conditionally:

```typescript
const editColumn: ColumnDef<Entity> = {
  id: 'actions',
  header: '',
  meta: { align: 'center' },
  cell: (info) => { /* edit button */ }
};

const columns = canUpdate ? [...baseColumns, editColumn] : baseColumns;
```

### Tabs with Status Filter

Most tables use active/inactive status:

```typescript
const tabs: DataTableTabsConfig<Entity> = {
  field: 'status',
  tabs: [
    { label: t('{entity}.tabs.active'), value: 'active' },
    { label: t('{entity}.tabs.inactive'), value: 'inactive' }
  ]
};
```

### Advanced Filters

Optional. Define `filterFields` array for advanced filtering:

```typescript
const filterFields: FilterFieldDefinition[] = [
  { id: 'name', label: t('{entity}.columns.name'), type: 'string' },
  { id: 'status', label: t('{entity}.columns.status'), type: 'enum',
    options: [
      { label: t('{entity}.status.active'), value: 'active' },
      { label: t('{entity}.status.inactive'), value: 'inactive' }
    ]
  },
  { id: 'someNumber', label: t('{entity}.columns.someNumber'), type: 'number' },
  { id: 'isActive', label: t('{entity}.columns.status'), type: 'boolean' }
];
```

### Custom Filters

For extra filter UI beyond advanced filters (e.g. branch selector in stock), pass `customFilter` as a React node.

### Action with Subscription Limit

```typescript
const action: DataTableAction | null = canCreate
  ? {
      label: t('{entity}.action.add{Entity}'),
      icon: PlusIcon,
      onClick: () => dialog.openDialog(),
      disabled: !limit.allowed,
      disabledReason: limit.message ?? undefined,
      permission: PERMISSIONS.{ENTITY}_CREATE
    }
  : null;
```
