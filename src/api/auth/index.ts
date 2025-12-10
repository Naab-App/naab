import { authClient } from '@/lib/auth-client';

export { authClient };

export const authKeys = {
  all: ['auth'] as const,
  getSession: ['auth', 'session'] as const
};

export async function getSessionFn() {
  const session = await authClient.getSession();
  return session;
}
