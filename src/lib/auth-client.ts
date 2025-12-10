import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_BASE_URL
});

export type SessionData = typeof authClient.$Infer.Session;

