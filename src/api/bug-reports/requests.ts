import { ensureData } from '../common/api-helpers';
import { apiClient, isLoggingOut } from '../openapi-instance';
import type {
  BugReportReplayUrlResponse,
  BugReportResponse,
  BugReportsListResponse,
  CreateBugReportReplayUploadUrlRequest,
  CreateBugReportReplayUploadUrlResponse,
  CreateBugReportRequest,
  CreateBugReportResponse,
  GetBugReportsQueryParams
} from './types';

async function getBugReportsFn(
  params?: GetBugReportsQueryParams
): Promise<BugReportsListResponse> {
  const response = await apiClient.GET('/api/v1/bug-reports', {
    params: { query: params }
  });

  return ensureData(
    response.data as BugReportsListResponse | undefined,
    '/api/v1/bug-reports'
  );
}

async function getBugReportFn(bugReportId: string): Promise<BugReportResponse> {
  const response = await apiClient.GET('/api/v1/bug-reports/{bugReportId}', {
    params: { path: { bugReportId } }
  });

  return ensureData(
    response.data as BugReportResponse | undefined,
    `/api/v1/bug-reports/${bugReportId}`
  );
}

async function getBugReportReplayUrlFn(
  bugReportId: string
): Promise<BugReportReplayUrlResponse> {
  const response = await apiClient.GET(
    '/api/v1/bug-reports/{bugReportId}/replay-url',
    {
      params: { path: { bugReportId } }
    }
  );

  return ensureData(
    response.data as BugReportReplayUrlResponse | undefined,
    `/api/v1/bug-reports/${bugReportId}/replay-url`
  );
}

async function createBugReportReplayUploadUrlFn(
  body: CreateBugReportReplayUploadUrlRequest
): Promise<CreateBugReportReplayUploadUrlResponse> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }

  const response = await apiClient.POST(
    '/api/v1/bug-reports/replay-upload-url',
    {
      body
    }
  );

  return ensureData(
    response.data as CreateBugReportReplayUploadUrlResponse | undefined,
    '/api/v1/bug-reports/replay-upload-url'
  );
}

async function createBugReportFn(
  body: CreateBugReportRequest
): Promise<CreateBugReportResponse> {
  if (isLoggingOut()) {
    throw new DOMException('Request aborted during logout', 'AbortError');
  }

  const response = await apiClient.POST('/api/v1/bug-reports', {
    body
  });

  return ensureData(
    response.data as CreateBugReportResponse | undefined,
    '/api/v1/bug-reports'
  );
}

export const functions = {
  getBugReports: getBugReportsFn,
  getBugReport: getBugReportFn,
  getBugReportReplayUrl: getBugReportReplayUrlFn,
  createBugReportReplayUploadUrl: createBugReportReplayUploadUrlFn,
  createBugReport: createBugReportFn
};

export {
  createBugReportFn,
  createBugReportReplayUploadUrlFn,
  getBugReportFn,
  getBugReportReplayUrlFn,
  getBugReportsFn
};
