import { useEffect } from 'react';
import type { FileRouteTypes } from '@/routeTree.gen';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { AuthLayout } from '@/components/pages/_auth/auth-layout';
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

  useEffect(() => {
    startRouteCodeWarmup(router);
  }, [router]);

  return <AuthLayout />;
}
