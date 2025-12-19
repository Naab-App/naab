import { Outlet, createFileRoute } from '@tanstack/react-router';

import { Breadcrumbs } from '@/components/core';
import { Sidebar } from '@/components/pages/_app';

export const Route = createFileRoute('/_app')({
  staticData: {
    noProtection: false
  },
  component: RouteComponent
});

function RouteComponent() {
  return (
    <main className="flex-1 flex overflow-y-hidden h-screen">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col overflow-y-hidden">
        <Breadcrumbs />
        <div className="flex-1 min-h-0 flex overflow-y-hidden">
          <Outlet />
        </div>
      </div>
    </main>
  );
}
