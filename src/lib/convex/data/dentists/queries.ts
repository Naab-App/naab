import { api as convexApi } from '@/lib/convex/api';
import type {
  GetDentistScheduleQueryParams,
  GetDentistsQueryParams,
  GetDentistsSummaryQueryParams
} from '@/lib/convex/data/dentists/types';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

type DentistScheduleQueryParams = GetDentistScheduleQueryParams & {
  dentistId: string;
};

const dentistListIds = {
  mustInclude: 'dentists'
} as const;
const dentistSummaryIds = {
  mustInclude: 'dentists'
} as const;
const dentistScheduleIds = {
  dentistId: 'dentists'
} as const;

export const queries = {
  list: makeConvexQuery<typeof convexApi.dentists.list, GetDentistsQueryParams>(
    convexApi.dentists.list,
    {
      ids: dentistListIds
    }
  ),

  summary: makeConvexQuery<
    typeof convexApi.dentists.summary,
    GetDentistsSummaryQueryParams
  >(convexApi.dentists.summary, {
    ids: dentistSummaryIds
  }),

  detail: makeConvexIdQuery(convexApi.dentists.get, 'dentistId', 'dentists'),

  schedule: makeConvexQuery<
    typeof convexApi.dentists.getSchedule,
    DentistScheduleQueryParams
  >(convexApi.dentists.getSchedule, {
    ids: dentistScheduleIds
  }),

  eligibleMembers: makeConvexQuery(convexApi.dentists.eligibleMembers)
};

export const toDentistListRequestArgs = queries.list.args;
export const toDentistSummaryRequestArgs = queries.summary.args;
export const toDentistRequestArgs = queries.detail.args;
export const toDentistScheduleRequestArgs = queries.schedule.args;
export const toEligibleMembersRequestArgs = queries.eligibleMembers.args;
