import { type ReactNode, createElement, useEffect } from 'react';
import { queries as authQueries } from '@/lib/convex/data/auth/queries';
import type {
  AuthQueryOptions,
  SessionResponse
} from '@/lib/convex/data/auth/types';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import {
  ConvexAuthProvider,
  useAuthActions as useConvexAuthActions
} from '@convex-dev/auth/react';
import { useQuery } from '@tanstack/react-query';
import { type ConvexReactClient, useConvexAuth } from 'convex/react';

type SessionData = NonNullable<SessionResponse['data']>;
type ConvexSignOutAction = (() => Promise<void>) | null;

interface ConvexAuthClientProviderProps {
  client: ConvexReactClient;
  children: ReactNode;
}

let registeredConvexSignOutAction: ConvexSignOutAction = null;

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

export const hooks = {
  useAuthActions: () => useConvexAuthActions(),

  useAuthState: () => useConvexAuth(),

  useGetCurrentUser: (options?: AuthQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...authQueries.currentUser(undefined, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useGetCurrentUserAuthAccounts: (options?: AuthQueryOptions) => {
    const isEnabled = options?.enabled ?? true;
    const query = useQuery({
      ...authQueries.authAccounts(undefined, isEnabled)
    });

    return {
      ...query,
      isPending: isEnabled && query.isPending
    };
  },

  useSession: () => {
    const userQuery = useQuery({
      ...authQueries.currentUser()
    });
    const user = userQuery.data;
    const activeClinicQuery = clinicHooks.useGetActiveClinicSelection({
      enabled: !!user
    });
    const activeClinic = activeClinicQuery.data;
    const isUserLoading = userQuery.isPending;
    const isActiveClinicLoading = !!user && activeClinicQuery.isPending;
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
