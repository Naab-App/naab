import { Outlet, createFileRoute } from '@tanstack/react-router';

import { CommandMenuProvider, Sidebar } from '@/components/pages/_app';

export const Route = createFileRoute('/_app')({
  staticData: {
    noProtection: false
  },
  component: RouteComponent
});

function RouteComponent() {
  return (
    <CommandMenuProvider>
      <main className="flex-1 flex overflow-y-hidden h-screen">
        <Sidebar />
        <Outlet />
      </main>
    </CommandMenuProvider>
  );
}
