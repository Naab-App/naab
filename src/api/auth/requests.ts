import { authClient } from '@/lib/auth-client';

export async function getSessionFn() {
  const session = await authClient.getSession();
  return session;
}

export { authClient };
