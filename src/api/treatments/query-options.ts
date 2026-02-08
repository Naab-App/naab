import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type {
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams
} from './types';

export const queryOptions = {
  list: (params?: GetTreatmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getTreatments(params)
    }),
  summary: (params?: GetTreatmentsSummaryQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.summary(params),
      queryFn: () => functions.getTreatmentsSummary(params)
    }),
  detail: (treatmentId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(treatmentId),
      queryFn: () => functions.getTreatment(treatmentId)
    })
};

export const treatmentsListQueryOptions = queryOptions.list;
export const treatmentsSummaryQueryOptions = queryOptions.summary;
export const treatmentDetailQueryOptions = queryOptions.detail;
