import { authClient } from '@/lib/auth-client';

export const functions = {
  getSession: async () => {
    const session = await authClient.getSession();
    return session;
  },
  listAccounts: async () => {
    const accounts = await authClient.listAccounts();
    if (accounts.error) {
      throw accounts.error;
    }
    if (!accounts.data) {
      throw new Error('No data returned from list accounts');
    }
    return accounts.data;
  }
};

export const getSessionFn = functions.getSession;
export const listAccountsFn = functions.listAccounts;
export { authClient };
