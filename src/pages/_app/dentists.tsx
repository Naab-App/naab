import { useEffect, useState } from 'react';

import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common';
import type { GetDentistsQueryParams } from '@/api/dentists';
import type { DentistTabFilter } from '@/schemas/routes/_app/dentists';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { PERMISSIONS } from '@/constants/core/permissions';
import {
  buildQueryParams,
  getSortingParams,
  usePermissions
} from '@/hooks/common';
import { useDentists } from '@/hooks/pages/_app/dentists';

const dentistSortFieldMap = {
  name: 'name',
  phone: 'phone',
  commissionRate: 'commissionRate'
} as const;

type DentistSortField = 'createdAt' | 'name' | 'phone' | 'commissionRate';

const DEFAULT_TAB_FILTER: DentistTabFilter = 'all';

function getHasCommissionParam(
  tab: DentistTabFilter
): 'true' | 'false' | undefined {
  if (tab === 'with_commission') {
    return 'true';
  }
  if (tab === 'without_commission') {
    return 'false';
  }
  return undefined;
}

export function DentistsPage() {
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/dentists' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([]);
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);

  const sortingParams = getSortingParams<DentistSortField>(
    sorting,
    dentistSortFieldMap
  );

  const hasCommission = getHasCommissionParam(tabFilter);

  const queryParams: GetDentistsQueryParams = {
    ...(search ? { search } : {}),
    ...(hasCommission ? { hasCommission } : {}),
    ...(sortingParams.sortBy
      ? { sortBy: sortingParams.sortBy, sortOrder: sortingParams.sortOrder }
      : {})
  };

  const dentistsQuery = api.dentists.hooks.useGetDentists(
    buildQueryParams(queryParams),
    { enabled: canReadDentists }
  );
  const dentistsData = dentistsQuery.data;

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled: canReadDentists
  });

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/dentists',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = (value: DentistTabFilter) => {
    navigate({ to: '/dentists', search: (prev) => ({ ...prev, tab: value }) });
  };

  const dentists = useDentists({
    dentistsData: dentistsData ?? createEmptyPaginatedResponse({ limit: 100 }),
    membersData: staffQuery.data?.members ?? [],
    isFetching: dentistsQuery.isFetching,
    onSearchChange: setSearch,
    onSortingChange: setSorting,
    initialSorting: sorting,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <PageLayout>
      <DentistsTable dentists={dentists} />
    </PageLayout>
  );
}
