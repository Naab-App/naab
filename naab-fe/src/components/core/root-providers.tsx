import type { ReactNode } from 'react';
import { Suspense, lazy, useEffect } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { getCachedConvexAuthSession } from '@/lib/convex/auth-session';
import { convexClient, queryClient } from '@/lib/convex/client';
import { ConvexAuthActionRegistrar } from '@/lib/convex/data/auth';
import { ConvexAuthClientProvider } from '@/lib/convex/data/auth/hooks';
import {
  queryPersistenceOptions,
  resumePersistedQueryMutations
} from '@/lib/convex/query-persistence';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { useIsRestoring } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { RootErrorBoundary } from '@/components/core/root-error-boundary';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog';
import { DialogLayerToaster, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useDialogSubmitHotkey } from '@/hooks/core/dialog-submit-hotkey';
import { GlobalInitializer } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { installGlobalFormErrorFocus } from '@/utils/common/global-form-error-focus';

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
  const hasCachedAuthenticatedSession =
    getCachedConvexAuthSession()?.isAuthenticated === true;

  if (isRestoring && !hasCachedAuthenticatedSession) {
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

function ConvexAuthProvider(props: RootProvidersProps) {
  if (!convexClient) {
    return props.children;
  }

  return (
    <ConvexAuthClientProvider client={convexClient}>
      {props.children}
    </ConvexAuthClientProvider>
  );
}

export function RootProviders(props: RootProvidersProps) {
  return (
    <HotkeysProvider defaultOptions={HOTKEY_DEFAULT_OPTIONS}>
      <TooltipProvider delay={0}>
        <I18nProvider>
          <ConvexAuthProvider>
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
          </ConvexAuthProvider>
        </I18nProvider>
      </TooltipProvider>
    </HotkeysProvider>
  );
}
