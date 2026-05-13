# Table Page Reference

## Arabic Pluralization (الجموع العربية)

Arabic has 6 plural forms. i18next uses `_zero`, `_one`, `_two`, `_few`, `_many`, `_other` suffixes.

### Rules

| Suffix | Count | Arabic Grammar |
|--------|-------|----------------|
| `_zero` | 0 | Use singular or plural |
| `_one` | 1 | Singular (مفرد) |
| `_two` | 2 | Dual (مثنى) |
| `_few` | 3-10 | Plural (جمع قلة / جمع تكسير) |
| `_many` | 11-99 | Accusative singular (تمييز - منصوب) |
| `_other` | 100+ | Singular (مفرد) |

### Entries vs Documents

- **`entries`**: The label next to the count in the header (e.g. "10 **مرضى**"). No `{{count}}` in the value.
- **`documents`**: The page size selector label (e.g. "**10 مرضى**"). Includes `{{count}}` in the value.

### Examples from Existing Tables

#### Patients (مرضى)
```json
"entries_zero": "مريض",
"entries_one": "مريض",
"entries_two": "مريضان",
"entries_few": "مرضى",
"entries_many": "مريضاً",
"entries_other": "مريض",
"documents_zero": "{{count}} مرضى",
"documents_one": "{{count}} مريض",
"documents_two": "{{count}} مرضى",
"documents_few": "{{count}} مرضى",
"documents_many": "{{count}} مريض",
"documents_other": "{{count}} مريض"
```

#### Branches (فروع)
```json
"entries_zero": "فرع",
"entries_one": "فرع",
"entries_two": "فرعان",
"entries_few": "فروع",
"entries_many": "فرعاً",
"entries_other": "فرع",
"documents_zero": "{{count}} فروع",
"documents_one": "{{count}} فرع",
"documents_two": "{{count}} فروع",
"documents_few": "{{count}} فروع",
"documents_many": "{{count}} فرع",
"documents_other": "{{count}} فرع"
```

#### Dentists (أطباء)
```json
"entries_zero": "طبيب",
"entries_one": "طبيب",
"entries_two": "طبيبان",
"entries_few": "أطباء",
"entries_many": "طبيباً",
"entries_other": "طبيب",
"documents_zero": "{{count}} أطباء",
"documents_one": "{{count}} طبيب",
"documents_two": "{{count}} أطباء",
"documents_few": "{{count}} أطباء",
"documents_many": "{{count}} طبيب",
"documents_other": "{{count}} طبيب"
```

#### Staff (موظفين)
```json
"entries_zero": "موظف",
"entries_one": "موظف",
"entries_two": "موظفان",
"entries_few": "موظفين",
"entries_many": "موظفاً",
"entries_other": "موظف",
"documents_zero": "{{count}} موظفين",
"documents_one": "{{count}} موظف",
"documents_two": "{{count}} موظفين",
"documents_few": "{{count}} موظفين",
"documents_many": "{{count}} موظف",
"documents_other": "{{count}} موظف"
```

#### Stock Items (أصناف)
```json
"entries_zero": "صنف",
"entries_one": "صنف",
"entries_two": "صنفان",
"entries_few": "أصناف",
"entries_many": "صنفاً",
"entries_other": "صنف",
"documents_zero": "{{count}} أصناف",
"documents_one": "{{count}} صنف",
"documents_two": "{{count}} أصناف",
"documents_few": "{{count}} أصناف",
"documents_many": "{{count}} صنف",
"documents_other": "{{count}} صنف"
```

#### Allergies (حساسيات)
```json
"entries_zero": "حساسية",
"entries_one": "حساسية",
"entries_two": "حساسيتان",
"entries_few": "حساسيات",
"entries_many": "حساسية",
"entries_other": "حساسية",
"documents_zero": "{{count}} حساسيات",
"documents_one": "{{count}} حساسية",
"documents_two": "{{count}} حساسيات",
"documents_few": "{{count}} حساسيات",
"documents_many": "{{count}} حساسية",
"documents_other": "{{count}} حساسية"
```

### Pattern for `entries` Translations

For a new Arabic word, fill in:
```
entries_zero: "{singular}"
entries_one: "{singular}"
entries_two: "{dual}"       ← add ان to singular if regular, otherwise use broken dual
entries_few: "{plural}"     ← جمع تكسير or جمع مؤنث سالم
entries_many: "{accusative}" ← add اً to singular for masculine, or same as singular for feminine
entries_other: "{singular}"
```

### Pattern for `documents` Translations

For `documents`, the pattern varies by count:
```
documents_zero: "{{count}} {plural}"
documents_one: "{{count}} {singular}"
documents_two: "{{count}} {plural}"
documents_few: "{{count}} {plural}"
documents_many: "{{count}} {singular}"
documents_other: "{{count}} {singular}"
```

## Complete Translation Template

### English (`en.json`)

```json
"{entity}": {
  "columns": {
    "name": "{Entity} Name",
    "status": "Status"
  },
  "tabs": {
    "all": "All {Entities}",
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

### Arabic (`ar.json`)

```json
"{entity}": {
  "columns": {
    "name": "اسم {ar_entity}",
    "status": "الحالة"
  },
  "tabs": {
    "all": "جميع {ar_plural}",
    "active": "نشط",
    "inactive": "غير نشط"
  },
  "status": {
    "active": "نشط",
    "inactive": "غير نشط"
  },
  "action": {
    "add{Entity}": "إضافة {ar_singular}"
  },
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

## Icon Selection Guide

Choose icons from `@phosphor-icons/react` that semantically match the entity:

| Domain | Suggested Icons |
|--------|----------------|
| People/Users | `UsersIcon`, `UserIcon`, `UserCircleIcon`, `IdentificationBadgeIcon` |
| Medical | `StethoscopeIcon`, `PillIcon`, `HeartbeatIcon`, `FirstAidKitIcon`, `SyringeIcon` |
| Places | `BuildingsIcon`, `HouseIcon`, `MapPinIcon`, `GlobeIcon` |
| Items/Products | `PackageIcon`, `CubeIcon`, `ShoppingCartIcon`, `ArchiveIcon` |
| Finance | `ReceiptIcon`, `CurrencyDollarIcon`, `WalletIcon`, `BankIcon` |
| Documents | `FileArrowDownIcon`, `FileTextIcon`, `ClipboardTextIcon`, `NotePencilIcon` |
| Alerts/Warnings | `WarningDiamondIcon`, `WarningCircleIcon`, `BellIcon` |
| Calendar/Time | `CalendarIcon`, `ClockIcon`, `TimerIcon` |

## Sort Field Mapping

When the table has server-side sorting, define a mapping from column accessor keys to API sort fields:

```typescript
const sortFieldMap = {
  name: 'name',        // column accessorKey → API sort field
  phone: 'phone',
  createdAt: 'createdAt',
  status: 'isActive'   // column key can differ from API field
} as const;

type SortField = 'name' | 'phone' | 'createdAt' | 'isActive';
```

## Page Component Template

Full template for the page component with all patterns:

```typescript
import { useCallback, useEffect, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import {
  hooks as {entity}Api,
  queries as {entity}Queries,
  type Get{Entities}QueryParams
} from '@/lib/convex/data/{entity}';
import { PageLayout } from '@/components/common/page-layout';
import { {Entity}Table } from '@/components/pages/_app/{entity}';
import { PERMISSIONS } from '@/constants/core/permissions';
import { createEmptyPaginatedResponse } from '@/hooks/common/resolved-paginated-query-data';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { use{Entity} } from '@/hooks/pages/_app/{entity}';
import type { {Entity}Search } from '@/schemas/routes/_app/{entity}';

const sortFieldMap = { /* ... */ } as const;
type {Entity}SortField = /* union of API field names */;

const DEFAULT_PAGE_SIZE = 10;

export function {Entity}Page() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const { tab } = useSearch({ from: '/_app/{entity}' });
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(PERMISSIONS.{ENTITY}_READ);
  const prevTabRef = useRef(tab);

  // Reset page on tab change
  useEffect(() => {
    if (prevTabRef.current === tab) return;
    prevTabRef.current = tab;
    setPage(1);
  }, [tab]);

  const sortingParams = getSortingParams<{Entity}SortField>(
    sorting, sortFieldMap
  );

  const buildQueryParamsFn = useCallback(
    (tabValue: {Entity}Search['tab'], pageValue: number): Get{Entities}QueryParams => {
      const isActiveFilter =
        tabValue === 'active' ? true
        : tabValue === 'inactive' ? false
        : undefined;
      return {
        page: pageValue,
        limit: pageSize,
        ...(search ? { search } : {}),
        ...(typeof isActiveFilter === 'boolean' ? { isActive: isActiveFilter } : {}),
        ...(sortingParams.sortBy
          ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
          : {})
      };
    },
    [pageSize, search, sortingParams.sortBy, sortingParams.sortOrder]
  );

  const queryParams = buildQueryParamsFn(tab, page);
  const query = {entity}Api.useGet{Entities}(
    buildQueryParams(queryParams),
    { enabled: canRead }
  );
  const data = query.data;

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handleSortingChange = useCallback((newSorting: SortingState) => {
    setSorting(newSorting);
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newSize: number) => {
    setPageSize(newSize);
    setPage(1);
  }, []);

  const prefetchTabData = useCallback(
    async (value: NonNullable<{Entity}Search['tab']>) => {
      if (!canRead) return;
      await queryClient.ensureQueryData(
        {entity}Queries.list(
          buildQueryParams(buildQueryParamsFn(value, 1))
        )
      );
    },
    [buildQueryParamsFn, canRead, queryClient]
  );

  const {entity} = use{Entity}({
    {entity}Data: data ?? createEmptyPaginatedResponse({ limit: pageSize }),
    isFetching: query.isFetching,
    onSearchChange: handleSearchChange,
    onSortingChange: handleSortingChange,
    initialSorting: sorting,
    serverPagination: {
      page,
      pageSize,
      total: data?.meta?.total,
      onPageChange: handlePageChange,
      onPageSizeChange: handlePageSizeChange
    }
  });

  return (
    <PageLayout>
      <{Entity}Table {entity}={{entity}} onTabPrefetch={prefetchTabData} />
    </PageLayout>
  );
}
```
