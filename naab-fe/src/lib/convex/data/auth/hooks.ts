import { type ReactNode, createElement, useEffect } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type {
  AuthQueryOptions,
  SessionResponse
} from '@/lib/convex/data/auth/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { useMutation as useConvexMutation } from '@/lib/convex/hooks';
import {
  ConvexAuthProvider,
  useAuthActions as useConvexAuthActions
} from '@convex-dev/auth/react';
import { useQuery } from '@tanstack/react-query';
import { type ConvexReactClient, useConvexAuth } from 'convex/react';

type SessionData = NonNullable<SessionResponse['data']>;
type ConvexSignOutAction = (() => Promise<void>) | null;
const LAST_SEEN_TOUCH_STORAGE_KEY = 'naab:last-seen-touch:v1';
const LAST_SEEN_TOUCH_INTERVAL_MS = 1000 * 60 * 5;

interface ConvexAuthClientProviderProps {
  client: ConvexReactClient;
  children: ReactNode;
}

let registeredConvexSignOutAction: ConvexSignOutAction = null;

function readLastSeenTouchMs(userId: string): number {
  if (typeof window === 'undefined') {
    return 0;
  }

  const raw = window.localStorage.getItem(
    `${LAST_SEEN_TOUCH_STORAGE_KEY}:${userId}`
  );
  const parsed = raw ? Number(raw) : 0;

  return Number.isFinite(parsed) ? parsed : 0;
}

function writeLastSeenTouchMs(userId: string, value: number) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(
    `${LAST_SEEN_TOUCH_STORAGE_KEY}:${userId}`,
    String(value)
  );
}

export function getRegisteredConvexSignOutAction(): ConvexSignOutAction {
  return registeredConvexSignOutAction;
}

export function ConvexAuthActionRegistrar() {
  const { signOut } = useConvexAuthActions();

  useEffect(() => {
    registeredConvexSignOutAction = signOut;

    return () => {
      if (registeredConvexSignOutAction === signOut) {
        registeredConvexSignOutAction = null;
      }
    };
  }, [signOut]);

  return null;
}

export function ConvexAuthClientProvider(props: ConvexAuthClientProviderProps) {
  return createElement(
    ConvexAuthProvider,
    { client: props.client } as Parameters<typeof ConvexAuthProvider>[0],
    props.children
  );
}

const hooks = {
  useAuthActions: () => useConvexAuthActions(),

  useAuthState: () => useConvexAuth(),

  useGetCurrentUser: (options?: AuthQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...authQueries.currentUser(undefined, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending && query.data === undefined
    };
  },

  useGetCurrentUserAuthAccounts: (options?: AuthQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...authQueries.authAccounts(undefined, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending && query.data === undefined
    };
  },

  useSession: () => {
    const userQuery = useQuery({
      ...authQueries.currentUser()
    });
    const user = userQuery.data;
    const touchLastSeen = useConvexMutation(convexApi.users.touchLastSeen);
    const activeClinicQuery = clinicHooks.useGetActiveClinicSelection({
      enabled: !!user
    });
    const activeClinic = activeClinicQuery.data;
    const isUserLoading = userQuery.isPending && user === undefined;
    const isActiveClinicLoading =
      !!user && activeClinicQuery.isPending && activeClinic === undefined;
    const data: SessionData | null = user
      ? {
          session: {
            activeOrganizationId: activeClinic?.id ?? null
          },
          user: {
            id: user._id,
            name: user.name ?? '',
            email: user.email ?? '',
            emailVerified: !!user.emailVerificationTime,
            image: user.image ?? null,
            isSuperAdmin: user.isSuperAdmin === true
          }
        }
      : null;

    useEffect(() => {
      if (!user) {
        return;
      }

      const now = Date.now();
      const lastTouchMs = readLastSeenTouchMs(user._id);
      if (now - lastTouchMs < LAST_SEEN_TOUCH_INTERVAL_MS) {
        return;
      }

      writeLastSeenTouchMs(user._id, now);
      void touchLastSeen({}).catch(() => {
        writeLastSeenTouchMs(user._id, lastTouchMs);
      });
    }, [touchLastSeen, user]);

    return {
      data,
      isPending: isUserLoading || isActiveClinicLoading,
      isLoading: isUserLoading || isActiveClinicLoading,
      error: null
    };
  }
};

export const auth = hooks;
export const useSession = hooks.useSession;
