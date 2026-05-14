import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { queryClient } from '@/lib/convex/client';
import { ConvexAuthActionRegistrar } from '@/lib/convex/data/auth';
import { ConvexRootProvider } from '@/lib/convex/provider';
import {
  queryPersistenceOptions,
  resumePersistedQueryMutations
} from '@/lib/convex/query-persistence';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { ThemeProvider } from 'next-themes';
import { RootErrorBoundary } from '@/components/core/root-error-boundary';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog';
import { DialogLayerToaster, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useDialogSubmitHotkey } from '@/hooks/core/dialog-submit-hotkey';
import { GlobalInitializer } from '@/stores/global';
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
                <GlobalDialogSubmitHotkey />
                <GlobalFormErrorFocus />
                <ConvexAuthActionRegistrar />
                <GlobalInitializer />
                <Toaster />
                <DialogLayerToaster />
                <SignOutConfirmationDialog />
                <RootErrorBoundary>{props.children}</RootErrorBoundary>
              </PersistQueryClientProvider>
            </ConvexRootProvider>
          </I18nProvider>
        </ThemeProvider>
      </TooltipProvider>
    </HotkeysProvider>
  );
}
