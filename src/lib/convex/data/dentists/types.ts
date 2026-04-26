import type { UnbrandConvexIds } from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import type { FunctionArgs, FunctionReturnType } from 'convex/server';

export type DentistResponse = FunctionReturnType<typeof api.dentists.get>;

export type DentistListResponse = FunctionReturnType<typeof api.dentists.list>;
export type DentistListItem = DentistListResponse['data'][number];

export type DentistSummaryListResponse = FunctionReturnType<
  typeof api.dentists.summary
>;
export type DentistSummaryListItem = DentistSummaryListResponse['data'][number];

export type DentistScheduleResponse = FunctionReturnType<
  typeof api.dentists.getSchedule
>;
export type EligibleMembersResponse = FunctionReturnType<
  typeof api.dentists.eligibleMembers
>;

export type CreateDentistRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.dentists.create>
>;
export type CreateDentistResponse = FunctionReturnType<
  typeof api.dentists.create
>;

export type UpdateDentistRequest = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.dentists.update>>,
  'dentistId'
>;
export type UpdateDentistResponse = FunctionReturnType<
  typeof api.dentists.update
>;

export type DeleteDentistResponse = FunctionReturnType<
  typeof api.dentists.remove
>;
export type RestoreDentistResponse = FunctionReturnType<
  typeof api.dentists.restore
>;

export type PromoteMemberRequest = UnbrandConvexIds<
  FunctionArgs<typeof api.dentists.promoteMember>
>;
export type PromoteMemberResponse = FunctionReturnType<
  typeof api.dentists.promoteMember
>;

export type GetDentistsQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dentists.list>
>;
export type GetDentistsSummaryQueryParams = UnbrandConvexIds<
  FunctionArgs<typeof api.dentists.summary>
>;
export type GetDentistScheduleQueryParams = Omit<
  UnbrandConvexIds<FunctionArgs<typeof api.dentists.getSchedule>>,
  'dentistId'
>;
export type DentistSortBy = NonNullable<GetDentistsQueryParams['sortBy']>;

export interface DentistsQueryOptions {
  enabled?: boolean;
}
