import { queryOptions as tanstackQueryOptions } from '@tanstack/react-query';

import { keys } from './keys';
import { functions } from './requests';
import type { GetPatientAttachmentsQueryParams } from './types';

export const queryOptions = {
  list: (params: GetPatientAttachmentsQueryParams) =>
    tanstackQueryOptions({
      queryKey: keys.list(params),
      queryFn: () => functions.getPatientAttachments(params),
      enabled: !!params.patientId
    }),
  detail: (attachmentId: string) =>
    tanstackQueryOptions({
      queryKey: keys.detail(attachmentId),
      queryFn: () => functions.getPatientAttachment(attachmentId),
      enabled: !!attachmentId
    })
};

export const patientAttachmentsQueryOptions = queryOptions.list;
export const patientAttachmentQueryOptions = queryOptions.detail;
