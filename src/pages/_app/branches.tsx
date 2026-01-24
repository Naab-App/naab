import { useQuery } from '@tanstack/react-query';

import { branchesListQueryOptions } from '@/api/branches';
import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { useBranches } from '@/hooks/pages/_app/branches';

export function BranchesPage() {
  const { data: branchesData } = useQuery(branchesListQueryOptions());
  const branches = useBranches({ branchesData: branchesData ?? [] });
  return (
    <PageLayout>
      <BranchesTable branches={branches} />
    </PageLayout>
  );
}
