import { Outlet, createFileRoute } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { useAuthStore } from '@/stores/auth';
import { loader } from '@/utils/pages/_app';

export const Route = createFileRoute('/_app')({
  loader,
  component: RouteComponent
});

function RouteComponent() {
  useDocumentTitle();
  const isLoggingOut = useAuthStore((state) => state.isLoggingOut);

  if (isLoggingOut) {
    return (
      <main className="flex overflow-y-hidden h-dvh items-center justify-center">
        <div className="h-1 w-32 rounded-full bg-muted animate-pulse" />
      </main>
    );
  }

  return (
    <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
      <Sidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
        <AppHeader />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
