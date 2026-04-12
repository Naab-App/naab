import { ensureData } from '../common/api-helpers';
import { apiClient } from '../openapi-instance';

import type {
  SubmitWaitlistApplicationBody,
  SubmitWaitlistApplicationResponse
} from './types';

interface WaitlistPostClient {
  POST: (
    path: '/api/v1/waitlist',
    init: { body: Record<string, string> }
  ) => Promise<{
    data?: SubmitWaitlistApplicationResponse;
    response: Response;
  }>;
}

/**
 * Public waitlist intake. Regenerate OpenAPI types (`bun run typegen`) to use apiClient.POST without this assertion.
 */
async function submitWaitlistApplicationFn(
  body: SubmitWaitlistApplicationBody
): Promise<SubmitWaitlistApplicationResponse> {
  const payload: Record<string, string> = {
    email: body.email.trim()
  };
  const first = body.firstName?.trim();
  const last = body.lastName?.trim();
  if (first) {
    payload.firstName = first;
  }
  if (last) {
    payload.lastName = last;
  }

  const client = apiClient as unknown as WaitlistPostClient;
  const response = await client.POST('/api/v1/waitlist', { body: payload });

  return ensureData(
    response.data as SubmitWaitlistApplicationResponse | undefined,
    '/api/v1/waitlist'
  );
}

export const functions = {
  submitWaitlistApplication: submitWaitlistApplicationFn
};
