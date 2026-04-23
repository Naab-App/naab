import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';

export async function listCurrentUserAuthAccounts() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return await convexClient.query(
    convexApi.users.listCurrentUserAuthAccounts,
    {}
  );
}
