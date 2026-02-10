import { useCallback, useEffect, useRef, useState } from 'react';

import { useNavigate, useSearch } from '@tanstack/react-router';

import { api } from '@/api';
import { PageLayout } from '@/components/common/page-layout';
import { AllergiesTable } from '@/components/pages/_app/allergies';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useAllergies } from '@/hooks/pages/_app/allergies';
import type { AllergyTabFilter } from '@/schemas/routes/_app/allergies';

const DEFAULT_TAB_FILTER: AllergyTabFilter = 'all';

export function AllergiesPage() {
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/allergies' });
  const tabFilter = tab ?? DEFAULT_TAB_FILTER;
  const [search, setSearch] = useState('');
  const { hasPermission } = usePermissions();
  const canReadAllergies = hasPermission(PERMISSIONS.ALLERGIES_READ);
  const prevTabRef = useRef(tab);

  useEffect(() => {
    if (prevTabRef.current === tab) {
      return;
    }
    prevTabRef.current = tab;
  }, [tab]);

  const allergiesQuery = api.allergies.hooks.useGetAllergies({
    enabled: canReadAllergies
  });

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/allergies',
      search: (prev) => ({ ...prev, tab: DEFAULT_TAB_FILTER }),
      replace: true
    });
  }, [navigate, tab]);

  const handleTabFilterChange = useCallback(
    (value: AllergyTabFilter) => {
      navigate({
        to: '/allergies',
        search: (prev) => ({ ...prev, tab: value })
      });
    },
    [navigate]
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
  }, []);

  const allergies = useAllergies({
    allergiesData: allergiesQuery.data?.data ?? [],
    isFetching: allergiesQuery.isFetching,
    onSearchChange: handleSearchChange,
    search,
    tabFilter,
    onTabFilterChange: handleTabFilterChange
  });

  return (
    <PageLayout>
      <AllergiesTable allergies={allergies} />
    </PageLayout>
  );
}
