import { authClient } from '@/lib/auth-client';

export function useAuthClient() {
  return {
    signInEmail: authClient.signIn.email,
    signUpEmail: authClient.signUp.email,
    signInSocial: authClient.signIn.social,
    signOut: authClient.signOut,
    useSession: authClient.useSession
  };
}

