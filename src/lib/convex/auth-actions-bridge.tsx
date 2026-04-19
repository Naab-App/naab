import { useEffect } from 'react';
import { useAuthActions } from '@convex-dev/auth/react';

type ConvexSignOutAction = (() => Promise<void>) | null;

let registeredConvexSignOutAction: ConvexSignOutAction = null;

export function getRegisteredConvexSignOutAction(): ConvexSignOutAction {
  return registeredConvexSignOutAction;
}

export function ConvexAuthActionRegistrar() {
  const { signOut } = useAuthActions();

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
