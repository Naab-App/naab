import { useState } from 'react';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetDentistsQueryParams } from '@/api/dentists';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { buildQueryParams, getSortingParams } from '@/hooks/common';
import { useDentists } from '@/hooks/pages/_app/dentists';

const dentistSortFieldMap = {
  name: 'name',
  phone: 'phone',
  commissionRate: 'commissionRate'
} as const;

type DentistSortField = 'createdAt' | 'name' | 'phone' | 'commissionRate';

export function DentistsPage() {
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);

  const sortingParams = getSortingParams<DentistSortField>(
    sorting,
    dentistSortFieldMap
  );

  const queryParams: GetDentistsQueryParams = {
    ...(search ? { search } : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  };

  const { data: dentistsData } = api.dentists.useGetDentists(
    buildQueryParams(queryParams)
  );

  const dentists = useDentists({
    dentistsData: dentistsData ?? createEmptyPaginatedResponse({ limit: 100 }),
    onSearchChange: setSearch,
    onSortingChange: setSorting,
    initialSorting: sorting
  });

  return (
    <PageLayout>
      <DentistsTable dentists={dentists} />
    </PageLayout>
  );
}
