import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

const patientAttachmentPatientIds = {
  patientId: 'patients'
} as const;

export const queries = {
  page: makeConvexQuery(convexApi.patientAttachments.listPageForPatient, {
    ids: patientAttachmentPatientIds
  }),

  list: makeConvexQuery(convexApi.patientAttachments.listForPatient, {
    ids: patientAttachmentPatientIds
  }),

  detail: makeConvexIdQuery(
    convexApi.patientAttachments.get,
    'attachmentId',
    'patientAttachments'
  )
};

export const toPatientAttachmentPageRequestArgs = queries.page.args;
export const toPatientAttachmentListRequestArgs = queries.list.args;
export const toPatientAttachmentRequestArgs = queries.detail.args;
