import {
  familyAssignMembersEligiblePatientCountListParams,
  familyAssignMembersPatientCountListParams,
  familyAssignMembersPickerPageListParams
} from '@/hooks/pages/_app/families/family-assign-members-dialog-queries';
import { queries as familyQueries } from '@/lib/convex/data/families/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { type QueryClient } from '@tanstack/react-query';

export { FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE } from '@/hooks/pages/_app/families/family-assign-members-dialog-queries';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

function prefetchQuery(
  queryClient: QueryClient,
  options: PrefetchQueryArg
): void {
  void queryClient.prefetchQuery(options).catch(() => undefined);
}

export function prefetchFamilyAssignMembersDialogQueries(
  queryClient: QueryClient,
  familyId: string
): void {
  if (!familyId.length) {
    return;
  }

  prefetchQuery(queryClient, familyQueries.detail(familyId));
  prefetchQuery(
    queryClient,
    patientQueries.list(familyAssignMembersPatientCountListParams())
  );
  prefetchQuery(
    queryClient,
    patientQueries.list(
      familyAssignMembersEligiblePatientCountListParams(familyId)
    )
  );
  prefetchQuery(
    queryClient,
    patientQueries.list(familyAssignMembersPickerPageListParams(familyId, 1))
  );
}
