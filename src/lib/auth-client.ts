import { createAuthClient } from 'better-auth/react';
import { emailOTPClient, twoFactorClient } from 'better-auth/client/plugins';

const TWO_FACTOR_EMAIL_KEY = 'two_factor_email';

export function setTwoFactorEmail(email: string) {
  sessionStorage.setItem(TWO_FACTOR_EMAIL_KEY, email);
}

export function getTwoFactorEmail(): string {
  return sessionStorage.getItem(TWO_FACTOR_EMAIL_KEY) || '';
}

export function clearTwoFactorEmail() {
  sessionStorage.removeItem(TWO_FACTOR_EMAIL_KEY);
}

export const authClient = createAuthClient({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  fetchOptions: {
    credentials: 'include'
  },
  plugins: [
    emailOTPClient(),
    twoFactorClient({
      onTwoFactorRedirect() {
        const email = getTwoFactorEmail();
        window.location.href = `/verify-otp?email=${encodeURIComponent(email)}&type=two-factor`;
      }
    })
  ]
});

export type SessionData = typeof authClient.$Infer.Session;

