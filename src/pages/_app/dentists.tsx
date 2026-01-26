import { useState } from 'react';

import { api } from '@/api';

import { PageLayout } from '@/components/common/page-layout';
import { DentistsTable } from '@/components/pages/_app/dentists';
import { useDentists } from '@/hooks/pages/_app/dentists';

export function DentistsPage() {
  const [search, setSearch] = useState('');
  const { data: dentistsData } = api.dentists.useGetDentists(
    search ? { search } : undefined
  );
  const dentists = useDentists({
    dentistsData: dentistsData ?? {
      data: [],
      meta: {
        total: 0,
        page: 1,
        limit: 100,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false
      }
    },
    onSearchChange: setSearch
  });
  return (
    <PageLayout>
      <DentistsTable dentists={dentists} />
    </PageLayout>
  );
}
