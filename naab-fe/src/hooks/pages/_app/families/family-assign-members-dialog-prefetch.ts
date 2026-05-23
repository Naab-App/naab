import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { type QueryClient } from '@tanstack/react-query';
import { prefetchQuery } from '@/utils/common/prefetch-query';

export const FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE = 100;

export function prefetchFamilyAssignMembersDialogQueries(
  queryClient: QueryClient,
  familyId: string
): void {
  if (!familyId.length) {
    return;
  }

  prefetchQuery(queryClient, familyQueries.detail(familyId));
  prefetchQuery(queryClient, patientQueries.list({ page: 1, limit: 1 }));
  prefetchQuery(
    queryClient,
    patientQueries.list({
      page: 1,
      limit: 1,
      excludeFamilyId: familyId
    })
  );
  prefetchQuery(
    queryClient,
    patientQueries.list({
      page: 1,
      limit: FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE,
      search: undefined,
      excludeFamilyId: familyId,
      sortBy: 'fullName',
      sortOrder: 'asc'
    })
  );
}
