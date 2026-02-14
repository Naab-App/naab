import type { FileRouteTypes } from '@/routeTree.gen';
import { Outlet, createRootRoute } from '@tanstack/react-router';
import { RoutePendingFallback } from '@/components/core/route-pending-fallback';
import { Layout } from '@/components/core/layout';
import { guardRoute } from '@/utils/core/route-guards';

function RootShell() {
  // #region agent log
  fetch('http://127.0.0.1:7247/ingest/d2e53b8d-a1b3-40de-aa79-eab289f8c328',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'853ba7'},body:JSON.stringify({sessionId:'853ba7',location:'__root.tsx:RootShell',message:'RootShell render',data:{},timestamp:Date.now(),hypothesisId:'D'})}).catch(()=>{});
  // #endregion
  return (
    <>
      <Outlet />
      <Layout />
    </>
  );
}

export const Route = createRootRoute({
  pendingComponent: RoutePendingFallback,
  beforeLoad: async ({ matches }) => {
    const targetRoute = matches[matches.length - 1];
    const routePath = (targetRoute?.fullPath ??
      '/') as FileRouteTypes['fullPaths'];
    await guardRoute(routePath);
  },
  component: () => <RootShell />
});
