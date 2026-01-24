import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, twoFactorClient } from 'better-auth/client/plugins';

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  fetchOptions: {
    credentials: 'include'
  },
  plugins: [emailOTPClient(), twoFactorClient()]
});

export type SessionData = typeof authClient.$Infer.Session;
