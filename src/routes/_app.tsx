import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { loader } from '@/utils/pages/_app';

export const Route = createFileRoute('/_app')({
  loader,
  component: RouteComponent
});

function RouteComponent() {
  useDocumentTitle();

  // #region agent log
  fetch('http://127.0.0.1:7247/ingest/d2e53b8d-a1b3-40de-aa79-eab289f8c328',{method:'POST',headers:{'Content-Type':'application/json','X-Debug-Session-Id':'853ba7'},body:JSON.stringify({sessionId:'853ba7',location:'_app.tsx:RouteComponent',message:'_app RouteComponent render',data:{},timestamp:Date.now(),hypothesisId:'C'})}).catch(()=>{});
  // #endregion

  return (
    <main className="flex overflow-y-hidden h-dvh">
      <Sidebar />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-hidden">
        <AppHeader />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
