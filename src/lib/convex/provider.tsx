import type { ReactNode } from 'react';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import { convexClient } from '@/lib/convex/client';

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
