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
  const module = import.meta.env.DEV
    ? await import('@tanstack/react-query-devtools')
    : await import('@tanstack/react-query-devtools/production');

  return { default: module.ReactQueryDevtools };
});

interface RootProvidersProps {
  children: ReactNode;
}

function GlobalRootEffects() {
  useDialogSubmitHotkey();
  useEffect(() => installGlobalFormErrorFocus(), []);

  return null;
}

function QueryPersistenceGate(props: RootProvidersProps) {
  const isRestoring = useIsRestoring();
  const hasCachedAuthenticatedSession =
    getCachedConvexAuthSession()?.isAuthenticated === true;

  if (isRestoring && !hasCachedAuthenticatedSession) {
    return (
      <main className="flex h-dvh items-center justify-center overflow-hidden">
        <div className="h-1 w-32 animate-pulse rounded-full bg-muted" />
      </main>
    );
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
  const tree = (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={queryPersistenceOptions}
      onSuccess={resumePersistedQueryMutations}
    >
      <QueryPersistenceGate>
        <GlobalRootEffects />
        <ConvexAuthActionRegistrar />
        <GlobalInitializer />
        <Toaster />
        <DialogLayerToaster />
        <SignOutConfirmationDialog />
        <RootErrorBoundary>{props.children}</RootErrorBoundary>
      </QueryPersistenceGate>
      <ReactQueryDevtoolsGate />
    </PersistQueryClientProvider>
  );

  return (
    <HotkeysProvider defaultOptions={HOTKEY_DEFAULT_OPTIONS}>
      <TooltipProvider delay={0}>
        <I18nProvider>
          {convexClient ? (
            <ConvexAuthClientProvider client={convexClient}>
              {tree}
            </ConvexAuthClientProvider>
          ) : (
            tree
          )}
        </I18nProvider>
      </TooltipProvider>
    </HotkeysProvider>
  );
}
