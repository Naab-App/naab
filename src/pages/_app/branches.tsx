import { useState } from 'react';

import { api } from '@/api';

import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { useBranches } from '@/hooks/pages/_app/branches';

export function BranchesPage() {
  const [search, setSearch] = useState('');
  const { data: branchesData } = api.branches.useGetBranches(
    search ? { search } : undefined
  );
  const branches = useBranches({
    branchesData: branchesData ?? {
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
      <BranchesTable branches={branches} />
    </PageLayout>
  );
}
