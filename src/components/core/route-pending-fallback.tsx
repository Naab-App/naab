import { useEffect, useRef, useLayoutEffect } from 'react';
import '@/styles/nprogress.css';
import { AppHeader } from '@/components/core/app-header';
import { Layout } from '@/components/core/layout';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { getRouteType } from '@/constants/core/route-config';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { useRouterState } from '@tanstack/react-router';

const PROGRESS_DELAY_MS = 80;

function useNProgress() {
  useEffect(() => {
    const timer = setTimeout(() => NProgress.start(), PROGRESS_DELAY_MS);
    return () => {
      clearTimeout(timer);
      NProgress.done();
    };
  }, []);
}

export function DefaultPendingContent() {
  useNProgress();
  // #region agent log
  fetch('http://127.0.0.1:7247/ingest/d2e53b8d-a1b3-40de-aa79-eab289f8c328',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'853ba7'},body:JSON.stringify({sessionId:'853ba7',location:'route-pending-fallback.tsx:DefaultPendingContent',message:'DefaultPendingContent render',data:{},timestamp:Date.now(),hypothesisId:'B'})}).catch(()=>{});
  // #endregion
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto overflow-x-hidden">
      <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
    </div>
  );
}

export function RoutePendingFallback() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });
  const isLoading = useRouterState({ select: (s) => s.isLoading });
  const contentRef = useRef<HTMLDivElement>(null);

  useNProgress();

  const routeType = getRouteType(pathname);
  const isAppRoute = routeType === 'protected';

  // #region agent log
  fetch('http://127.0.0.1:7247/ingest/d2e53b8d-a1b3-40de-aa79-eab289f8c328',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'853ba7'},body:JSON.stringify({sessionId:'853ba7',location:'route-pending-fallback.tsx:RoutePendingFallback',message:'RoutePendingFallback render',data:{pathname,routeType,isAppRoute,isLoading},timestamp:Date.now(),hypothesisId:'A'})}).catch(()=>{});
  // #endregion

  useLayoutEffect(() => {
    if (!isAppRoute) return;
    const el = contentRef.current;
    if (!el) return;
    const { clientHeight, clientWidth, offsetHeight } = el;
    fetch('http://127.0.0.1:7247/ingest/d2e53b8d-a1b3-40de-aa79-eab289f8c328',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'853ba7'},body:JSON.stringify({sessionId:'853ba7',location:'route-pending-fallback.tsx:contentArea',message:'RoutePendingFallback content area dimensions',data:{clientHeight,clientWidth,offsetHeight},timestamp:Date.now(),hypothesisId:'E'})}).catch(()=>{});
  });

  if (isAppRoute) {
    return (
      <>
        <main className="flex overflow-y-hidden h-dvh">
          <Sidebar />
          <div className="flex min-h-0 flex-1 flex-col overflow-y-hidden">
            <AppHeader />
            <div ref={contentRef} className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto overflow-x-hidden">
              <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
            </div>
          </div>
        </main>
        <Layout />
      </>
    );
  }

  return (
    <>
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </div>
      <Layout />
    </>
  );
}
