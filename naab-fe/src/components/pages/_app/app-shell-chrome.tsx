import type { ReactNode } from 'react';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { useRouterState } from '@tanstack/react-router';
import { AppHeader } from '@/components/core/app-header';
import { Sidebar } from '@/components/pages/_app/side-bar/sidebar';
import { useDocumentTitle } from '@/hooks/core/document-title';
import { cn } from '@/utils/common/cn';

const HOTKEY_DEFAULT_OPTIONS = {
  hotkey: {
    eventType: 'keydown',
    enabled: true,
    preventDefault: false,
    stopPropagation: false,
    requireReset: true,
    ignoreInputs: true,
    conflictBehavior: 'warn'
  }
} as const;

interface AppShellChromeProps {
  children: ReactNode;
}

export function AppShellChrome(props: AppShellChromeProps) {
  useDocumentTitle();
  const shellScrollClass = useRouterState({
    select: (s) =>
      s.location.pathname === '/'
        ? 'app-shell-scroll-dashboard'
        : 'overflow-x-hidden overflow-y-auto'
  });

  return (
    <HotkeysProvider defaultOptions={HOTKEY_DEFAULT_OPTIONS}>
      <main className="flex h-dvh overflow-x-hidden overflow-y-hidden">
        <Sidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-hidden">
          <AppHeader />
          <div
            className={cn(
              shellScrollClass,
              'flex min-h-0 min-w-0 flex-1 flex-col'
            )}
          >
            {props.children}
          </div>
        </div>
      </main>
    </HotkeysProvider>
  );
}
