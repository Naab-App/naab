import { api } from '@/api';
import { createEmptyPaginatedResponse } from '@/api/common/api-helpers';
import { useQueryClient } from '@tanstack/react-query';
import { BranchesTable } from '@/components/pages/_app/branches/branches-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useBranches } from '@/hooks/pages/_app/branches';

export function BranchesPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canReadBranches = hasPermission(PERMISSIONS.BRANCHES_READ);

  const branchesQuery = api.branches.hooks.useGetBranches(undefined, {
    enabled: canReadBranches
  });

  const prefetchTabData = async () => {
    if (!canReadBranches) {
      return;
    }
    await queryClient.ensureQueryData(
      api.branches.queryOptions.list(undefined)
    );
  };

  const branches = useBranches({
    branchesData:
      branchesQuery.data ?? createEmptyPaginatedResponse(),
    isFetching: branchesQuery.isFetching
  });

  return <BranchesTable branches={branches} onTabPrefetch={prefetchTabData} />;
}
