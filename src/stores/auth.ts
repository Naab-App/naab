import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isTokenValid } from '@/utils/common';

type TokenType = 'auth' | 'invitation' | null;

interface AuthState {
  accessToken: string | null;
  tokenType: TokenType;
  isAuthenticated: boolean;
  isOnboarding: boolean;
  isLoading: boolean;
  isLoggingOut: boolean;
  setToken: (token: string) => void;
  clearToken: () => void;
  checkTokenValidity: () => boolean;
  getTokenType: (token: string) => TokenType;
  setLoggingOut: (value: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      tokenType: null,
      isAuthenticated: false,
      isOnboarding: false,
      isLoading: false,
      isLoggingOut: false,
      setLoggingOut: (value: boolean) => set({ isLoggingOut: value }),
      getTokenType: (token: string): TokenType => {
        try {
          const payload = JSON.parse(atob(token.split('.')[1]));
          return payload?.type === 'invitation'
            ? 'invitation'
            : payload?.type === 'auth'
              ? 'auth'
              : null;
        } catch {
          return null;
        }
      },

      setToken: (token: string) => {
        const isValid = isTokenValid(token);
        const tokenType = isValid ? get().getTokenType(token) : null;
        const isAuth = tokenType === 'auth';
        const isInvitation = tokenType === 'invitation';

        set({
          accessToken: isValid ? token : null,
          tokenType,
          isAuthenticated: isAuth,
          isOnboarding: isInvitation,
          isLoading: false
        });

        if (isValid) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            if (payload?.exp) {
              const ms = Math.max(0, payload.exp * 1000 - Date.now());
              setTimeout(() => {
                const { accessToken: current } = get();
                if (current && !isTokenValid(current)) {
                  set({
                    accessToken: null,
                    tokenType: null,
                    isAuthenticated: false,
                    isOnboarding: false
                  });
                }
              }, ms + 1000);
            }
          } catch {
            // ignore
          }
        }
      },

      clearToken: () => {
        set({
          accessToken: null,
          tokenType: null,
          isAuthenticated: false,
          isOnboarding: false,
          isLoading: false
        });
      },

      checkTokenValidity: () => {
        const { accessToken } = get();
        if (!accessToken) {
          set({ isAuthenticated: false, isOnboarding: false, tokenType: null });
          return false;
        }

        const isValid = isTokenValid(accessToken);
        if (!isValid) {
          set({
            accessToken: null,
            tokenType: null,
            isAuthenticated: false,
            isOnboarding: false
          });
        } else {
          const tokenType = get().getTokenType(accessToken);
          set({
            tokenType,
            isAuthenticated: tokenType === 'auth',
            isOnboarding: tokenType === 'invitation'
          });
        }

        return isValid;
      }
    }),
    {
      name: 'accessToken',
      storage: createJSONStorage(() => ({
        getItem: (name: string) => {
          if (typeof document === 'undefined') return null;
          const match = document.cookie.match(
            new RegExp('(?:^|; )' + encodeURIComponent(name) + '=([^;]*)')
          );
          const token = match ? decodeURIComponent(match[1]) : null;
          if (!token) return null;
          return JSON.stringify({ state: { accessToken: token }, version: 0 });
        },
        setItem: (name: string, value: string) => {
          if (typeof document === 'undefined') return;
          let maxAge: number | undefined;
          try {
            const parsed = JSON.parse(value);
            const token: string | undefined = parsed?.state?.accessToken;
            if (token) {
              const payload = JSON.parse(atob(token.split('.')[1]));
              if (payload?.exp) {
                const seconds = Math.floor(payload.exp - Date.now() / 1000);
                if (seconds > 0) maxAge = seconds;
              }
              const attrs = [
                'Path=/',
                'SameSite=Strict',
                location.protocol === 'https:' ? 'Secure' : undefined,
                maxAge ? `Max-Age=${maxAge}` : undefined
              ].filter(Boolean);
              document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(
                token
              )}; ${attrs.join('; ')}`;
              return;
            }
          } catch {
            // ignore malformed tokens
          }
          // If we reach here, remove cookie
          const attrs = [
            'Path=/',
            'SameSite=Strict',
            'Max-Age=0',
            location.protocol === 'https:' ? 'Secure' : undefined
          ].filter(Boolean);
          document.cookie = `${encodeURIComponent(name)}=; ${attrs.join('; ')}`;
        },
        removeItem: (name: string) => {
          if (typeof document === 'undefined') return;
          const attrs = [
            'Path=/',
            'SameSite=Strict',
            'Max-Age=0',
            location.protocol === 'https:' ? 'Secure' : undefined
          ].filter(Boolean);
          document.cookie = `${encodeURIComponent(name)}=; ${attrs.join('; ')}`;
        }
      })),
      partialize: (state) => ({ accessToken: state.accessToken }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) {
          const isValid = isTokenValid(state.accessToken);
          if (isValid) {
            try {
              const payload = JSON.parse(atob(state.accessToken.split('.')[1]));
              const tokenType =
                payload?.type === 'invitation'
                  ? 'invitation'
                  : payload?.type === 'auth'
                    ? 'auth'
                    : null;
              state.tokenType = tokenType;
              state.isAuthenticated = tokenType === 'auth';
              state.isOnboarding = tokenType === 'invitation';
            } catch {
              state.accessToken = null;
              state.tokenType = null;
              state.isAuthenticated = false;
              state.isOnboarding = false;
            }
          } else {
            state.accessToken = null;
            state.tokenType = null;
            state.isAuthenticated = false;
            state.isOnboarding = false;
          }
        }
      }
    }
  )
);
