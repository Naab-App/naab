import { authClient } from '@/lib/auth-client';

export const functions = {
  getSession: async () => {
    const session = await authClient.getSession();
    return session;
  }
};

export const getSessionFn = functions.getSession;
export { authClient };
