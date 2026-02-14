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
