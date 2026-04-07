import {
  infiniteQueryOptions,
  queryOptions as tanstackQueryOptions
} from '@tanstack/react-query';
import { GC_TIME, STALE_TIME } from '../common/constants';
import { getNextPageParam } from '../common/infinite-query-helpers';
import { PATIENT_ATTACHMENTS_PAGE_SIZE } from './constants';
import { keys } from './keys';
import { functions } from './requests';
import type { GetPatientAttachmentsQueryParams } from './types';

export const queryOptions = {
  list: (params: GetPatientAttachmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatientAttachments(params),
      enabled: !!params.patientId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    }),
  infiniteList: (params: Omit<GetPatientAttachmentsQueryParams, 'page'>) => {
    const limit = params.limit ?? PATIENT_ATTACHMENTS_PAGE_SIZE;

    return infiniteQueryOptions({
      queryKey: keys.infiniteList({ patientId: params.patientId, limit }),
      queryFn: ({ pageParam }) =>
        functions.getPatientAttachments({
          ...params,
          page: pageParam,
          limit
        }),
      initialPageParam: 1,
      getNextPageParam,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    });
  },
  detail: (attachmentId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(attachmentId),
      queryFn: () => functions.getPatientAttachment(attachmentId),
      enabled: !!attachmentId,
      staleTime: STALE_TIME.DEFAULT,
      gcTime: GC_TIME.DEFAULT
    })
};

export const patientAttachmentsQueryOptions = queryOptions.list;
export const patientAttachmentsInfiniteListQueryOptions = queryOptions.infiniteList;
export const patientAttachmentQueryOptions = queryOptions.detail;
