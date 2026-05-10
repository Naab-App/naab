import { api as convexApi } from '@/lib/convex/api';
import { makeConvexIdQuery, makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  list: makeConvexQuery(convexApi.exports.list),

  detail: makeConvexIdQuery(convexApi.exports.get, 'exportJobId', 'exportJobs'),

  downloadUrl: makeConvexIdQuery(
    convexApi.exports.getDownloadUrl,
    'exportJobId',
    'exportJobs'
  )
};

export const toExportJobListRequestArgs = queries.list.args;
export const toExportJobRequestArgs = queries.detail.args;
export const toExportDownloadUrlRequestArgs = queries.downloadUrl.args;
