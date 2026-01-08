import { useQuery } from '@tanstack/react-query';

import { branchesListQueryOptions } from '@/api/branches';
import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { useBranches } from '@/hooks/pages/_app/branches';

export function BranchesPage() {
  // Data is guaranteed to be in cache from route loader
  const { data: branchesData } = useQuery(branchesListQueryOptions());
  const branches = useBranches({ branchesData: branchesData ?? [] });
  const branchesTableProps = { branches };

  return (
    <PageLayout>
      <BranchesTable props={branchesTableProps} />
    </PageLayout>
  );
}
