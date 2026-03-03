import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { GetBranchesQueryParams } from '@/api/branches/types';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useServerAdvancedFilters } from '@/hooks/common/use-server-advanced-filters';
import { useBranches } from '@/hooks/pages/_app/branches';
import { useBranchFilterFields } from '@/hooks/pages/_app/branches/filter-fields';

function buildBranchesQueryParams(
  tab: string,
  search: string | undefined,
  filter: string | undefined
): GetBranchesQueryParams | undefined {
  const params: GetBranchesQueryParams = {};
  let hasParams = false;

  if (tab === 'active') {
    params.isActive = true;
    hasParams = true;
  }
  if (tab === 'inactive') {
    params.isActive = false;
    hasParams = true;
  }
  if (search) {
    params.search = search;
    hasParams = true;
  }
  if (filter) {
    params.filter = filter;
    hasParams = true;
  }

  return hasParams ? params : undefined;
}

export function BranchesPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);
  const { tab, filters } = useSearch({ from: '/_app/branches' });
  const tabFilter = tab ?? 'all';
  const [search, setSearch] = useState<string>('');
  const branchFilterFields = useBranchFilterFields();

  const handleFiltersChange = useCallback(
    (encoded: string | undefined) => {
      navigate({
        from: '/branches',
        to: '/branches',
        search: (prev) => ({ ...prev, filters: encoded }),
        replace: true
      });
    },
    [navigate]
  );

  const serverFilters = useServerAdvancedFilters({
    fields: branchFilterFields,
    feature: 'branches',
    initialFilterParam: filters,
    onFiltersChange: handleFiltersChange
  });

  const queryParams = useMemo(
    () =>
      buildBranchesQueryParams(
        tabFilter,
        search || undefined,
        serverFilters.serializedFilter
      ),
    [tabFilter, search, serverFilters.serializedFilter]
  );

  const branchesQuery = api.branches.hooks.useGetBranches(queryParams, {
    enabled: canReadBranches
  });

  const prefetchTabData = useCallback(
    async (value: string) => {
      if (!canReadBranches) return;
      await queryClient.ensureQueryData(
        api.branches.queryOptions.list(
          buildBranchesQueryParams(value, undefined, undefined)
        )
      );
    },
    [canReadBranches, queryClient]
  );

  const branches = useBranches({
    branchesData: branchesQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: branchesQuery.isFetching
  });

  return (
    <BranchesTable
      branches={branches}
      advancedFilters={serverFilters.advancedFilters}
      onSearchChange={setSearch}
      onTabPrefetch={prefetchTabData}
    />
  );
}
