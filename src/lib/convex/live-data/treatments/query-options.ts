import { queryOptions as tanstackQueryOptions } from '@/lib/convex/live-state';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { keys } from './keys';
import { functions } from './requests';
import type {
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams
} from '../common/api-types';

export const queryOptions = {
  list: (params?: GetTreatmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatments(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  summary: (params?: GetTreatmentsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreatmentsSummary(params),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    }),
  detail: (treatmentId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(treatmentId),
      queryFn: () => functions.getTreatment(treatmentId),
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG
    })
};

export const treatmentsListQueryOptions = queryOptions.list;
export const treatmentsSummaryQueryOptions = queryOptions.summary;
export const treatmentDetailQueryOptions = queryOptions.detail;
