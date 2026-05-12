import type { FileRouteTypes } from '@/routeTree.gen';
import { createFileRoute } from '@tanstack/react-router';
import { AuthLayout } from '@/components/pages/_auth/auth-layout';
import { guardAuthRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_auth')({
  errorComponent: false,
  beforeLoad: async ({ location }) => {
    const routePath = location.pathname as FileRouteTypes['fullPaths'];
    await guardAuthRoute(routePath);
  },
  component: AuthLayout
});
