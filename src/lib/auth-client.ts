import { appEnv } from '@/config/env';
import {
  emailOTPClient,
  oneTapClient,
  organizationClient,
  twoFactorClient
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: appEnv.VITE_API_BASE_URL,
  fetchOptions: {
    credentials: 'include'
  },
  plugins: [
    emailOTPClient(),
    twoFactorClient(),
    organizationClient(),
    ...(appEnv.VITE_ENABLE_GOOGLE_OAUTH
      ? [
          oneTapClient({
            clientId: appEnv.VITE_GOOGLE_OAUTH_CLIENT_ID
          })
        ]
      : [])
  ]
});

export type SessionData = typeof authClient.$Infer.Session;
