import type { ReactNode } from 'react';
import { Suspense, lazy, useEffect } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { queryClient } from '@/lib/convex/client';
import { ConvexAuthActionRegistrar } from '@/lib/convex/data/auth';
import { ConvexRootProvider } from '@/lib/convex/provider';
import {
  queryPersistenceOptions,
  resumePersistedQueryMutations
} from '@/lib/convex/query-persistence';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { ThemeProvider } from 'next-themes';
import { RootErrorBoundary } from '@/components/core/root-error-boundary';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog';
import { DialogLayerToaster, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useDialogSubmitHotkey } from '@/hooks/core/dialog-submit-hotkey';
import { GlobalInitializer } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { installGlobalFormErrorFocus } from '@/utils/common/global-form-error-focus';
import { THEME_STORAGE_KEY } from '@/utils/common/theme-storage';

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

const QueryDevtools = lazy(async () => {
  const { ReactQueryDevtools } = import.meta.env.DEV
    ? await import('@tanstack/react-query-devtools')
    : await import('@tanstack/react-query-devtools/production');

  return { default: ReactQueryDevtools };
});

interface RootProvidersProps {
  children: ReactNode;
}

function GlobalDialogSubmitHotkey() {
  useDialogSubmitHotkey();

  return null;
}

function GlobalFormErrorFocus() {
  useEffect(() => {
    const uninstall = installGlobalFormErrorFocus();

    return uninstall;
  }, []);

  return null;
}

function QueryPersistencePending() {
  return (
    <main className="flex h-dvh items-center justify-center overflow-hidden">
      <div className="h-1 w-32 animate-pulse rounded-full bg-muted" />
    </main>
  );
}

function QueryPersistenceGate(props: RootProvidersProps) {
  const isRestoring = useIsRestoring();

  if (isRestoring) {
    return <QueryPersistencePending />;
  }

  return props.children;
}

function ReactQueryDevtoolsGate() {
  const showQueryDevtools = useUserPreferencesStore(
    (state) => state.appearance.showQueryDevtools
  );

  if (!import.meta.env.DEV && !showQueryDevtools) {
    return null;
  }

  return (
    <Suspense fallback={null}>
      <QueryDevtools buttonPosition="bottom-left" initialIsOpen={false} />
    </Suspense>
  );
}

export function RootProviders(props: RootProvidersProps) {
  return (
    <HotkeysProvider defaultOptions={HOTKEY_DEFAULT_OPTIONS}>
      <TooltipProvider delay={0}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          forcedTheme="light"
          disableTransitionOnChange
          storageKey={THEME_STORAGE_KEY}
        >
          <I18nProvider>
            <ConvexRootProvider>
              <PersistQueryClientProvider
                client={queryClient}
                persistOptions={queryPersistenceOptions}
                onSuccess={resumePersistedQueryMutations}
              >
                <QueryPersistenceGate>
                  <GlobalDialogSubmitHotkey />
                  <GlobalFormErrorFocus />
                  <ConvexAuthActionRegistrar />
                  <GlobalInitializer />
                  <Toaster />
                  <DialogLayerToaster />
                  <SignOutConfirmationDialog />
                  <RootErrorBoundary>{props.children}</RootErrorBoundary>
                </QueryPersistenceGate>
                <ReactQueryDevtoolsGate />
              </PersistQueryClientProvider>
            </ConvexRootProvider>
          </I18nProvider>
        </ThemeProvider>
      </TooltipProvider>
    </HotkeysProvider>
  );
}
