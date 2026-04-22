import type { ReactNode } from 'react';
import { RootProviders } from '@/components/core/root-providers';

/**
 * Provider tree for the standalone auth entry (`auth-main.tsx`).
 * Matches the main app stack so hooks like `useAuthLayout` (Convex + TanStack Query + i18n) work on setup routes,
 * while the guest/setup layout split in `AuthLayout` keeps guest paths from loading deferred work.
 */
export function AuthRootProviders(props: { children: ReactNode }) {
  return <RootProviders>{props.children}</RootProviders>;
}
