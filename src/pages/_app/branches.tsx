import { getRouteApi } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import { BranchesTable } from '@/components/pages/_app/branches';
import { useBranches } from '@/hooks/pages/_app/branches';

const routeApi = getRouteApi('/_app/branches');

export function BranchesPage() {
  const loaderData = routeApi.useLoaderData();
  const branches = useBranches(loaderData);
  const branchesTableProps = { branches };

  return (
    <PageLayout>
      <BranchesTable props={branchesTableProps} />
    </PageLayout>
  );
}
