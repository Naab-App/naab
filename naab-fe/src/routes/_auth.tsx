import { useEffect } from 'react';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { useSession } from '@/lib/convex/data/auth';
import type { FileRouteTypes } from '@/routeTree.gen';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { AuthLayout } from '@/components/pages/_auth/auth-layout';
import { useAuthStore } from '@/stores/auth';
import {
  resetRouteCacheWarmup,
  startRouteCacheWarmup
} from '@/utils/core/loaders/route-cache-warmup';
import { startRouteCodeWarmup } from '@/utils/core/route-code-warmup';
import { guardAuthRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_auth')({
  errorComponent: false,
  beforeLoad: async ({ location }) => {
    const routePath = location.pathname as FileRouteTypes['fullPaths'];
    await guardAuthRoute(routePath);
  },
  component: RouteComponent
});

function RouteComponent() {
  const router = useRouter();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);
  const session = useSession();
  const cachedAuthSession = getCachedConvexAuthSession();
  const sessionUserId =
    session.data?.user.id ?? cachedAuthSession?.user?.id ?? null;
  const routeCacheWarmupKey = !sessionUserId ? null : sessionUserId;

  useEffect(() => {
    if (isLoggingOut) {
      resetRouteCacheWarmup();

      return;
    }

    startRouteCodeWarmup(router);

    if (!routeCacheWarmupKey) {
      resetRouteCacheWarmup();

      return;
    }

    startRouteCacheWarmup(router, routeCacheWarmupKey);
  }, [isLoggingOut, routeCacheWarmupKey, router]);

  return <AuthLayout />;
}
