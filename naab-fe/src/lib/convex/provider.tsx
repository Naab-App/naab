import type { ReactNode } from 'react';
import { convexClient } from '@/lib/convex/client';
import { ConvexAuthClientProvider } from '@/lib/convex/data/auth/hooks';

interface ConvexRootProviderProps {
  children: ReactNode;
}

export function ConvexRootProvider(props: ConvexRootProviderProps) {
  if (!convexClient) {
    return props.children;
  }

  return (
    <ConvexAuthClientProvider client={convexClient}>
      {props.children}
    </ConvexAuthClientProvider>
  );
}
