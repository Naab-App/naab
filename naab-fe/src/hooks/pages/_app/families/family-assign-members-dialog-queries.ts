import type { GetPatientsQueryParams } from '@/lib/convex/data/patients/types';

export const FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE = 100;

const PICKER_SORT = {
  sortBy: 'fullName',
  sortOrder: 'asc'
} as const satisfies Pick<GetPatientsQueryParams, 'sortBy' | 'sortOrder'>;

function resolveExcludeFamilyId(
  familyId: string | null | undefined
): string | undefined {
  if (!familyId?.length) {
    return undefined;
  }

  return familyId;
}

export function familyAssignMembersPatientCountListParams(): Pick<
  GetPatientsQueryParams,
  'page' | 'limit'
> {
  return { page: 1, limit: 1 };
}

export function familyAssignMembersEligiblePatientCountListParams(
  familyId: string | null | undefined
): GetPatientsQueryParams {
  return {
    ...familyAssignMembersPatientCountListParams(),
    excludeFamilyId: resolveExcludeFamilyId(familyId)
  };
}

export function familyAssignMembersPickerPageListParams(
  familyId: string | null | undefined,
  page: number,
  search?: string
): GetPatientsQueryParams {
  return {
    page,
    limit: FAMILY_ASSIGN_MEMBERS_PICKER_PAGE_SIZE,
    search,
    excludeFamilyId: resolveExcludeFamilyId(familyId),
    ...PICKER_SORT
  };
}
