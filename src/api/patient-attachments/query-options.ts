import { queryOptions } from '@tanstack/react-query';

import { patientAttachmentsKeys } from './keys';
import { getPatientAttachmentFn, getPatientAttachmentsFn } from './requests';
import type { GetPatientAttachmentsQueryParams } from './types';

export const patientAttachmentsQueryOptions = (
  params: GetPatientAttachmentsQueryParams
) =>
  queryOptions({
    queryKey: patientAttachmentsKeys.list(params),
    queryFn: () => getPatientAttachmentsFn(params),
    enabled: !!params.patientId
  });

export const patientAttachmentQueryOptions = (attachmentId: string) =>
  queryOptions({
    queryKey: patientAttachmentsKeys.detail(attachmentId),
    queryFn: () => getPatientAttachmentFn(attachmentId),
    enabled: !!attachmentId
  });
