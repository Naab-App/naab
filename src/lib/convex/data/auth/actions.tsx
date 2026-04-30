import { type ReactNode, createElement, useEffect } from 'react';
import {
  ConvexAuthProvider,
  useAuthActions as useConvexAuthActions
} from '@convex-dev/auth/react';
import type { ConvexReactClient } from 'convex/react';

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
