import {
  emailOTPClient,
  organizationClient,
  twoFactorClient
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import { appEnv } from '@/config/env';

export const authClient = createAuthClient({
  baseURL: appEnv.VITE_API_BASE_URL,
  fetchOptions: {
    credentials: 'include'
  },
  plugins: [emailOTPClient(), twoFactorClient(), organizationClient()]
});

export type SessionData = typeof authClient.$Infer.Session;
