import type { ReactNode } from 'react';
import { convexClient } from '@/lib/convex/client';
import { ConvexAuthProvider } from '@convex-dev/auth/react';

interface ConvexRootProviderProps {
  children: ReactNode;
}

export function ConvexRootProvider(props: ConvexRootProviderProps) {
  if (!convexClient) {
    return props.children;
  }

  return (
    <ConvexAuthProvider client={convexClient}>
      {props.children}
    </ConvexAuthProvider>
  );
}
