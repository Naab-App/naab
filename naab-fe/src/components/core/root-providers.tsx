import type { ReactNode } from 'react';
import { lazy, useEffect } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { queryClient } from '@/lib/convex/client';
import { ConvexAuthActionRegistrar } from '@/lib/convex/data/auth';
import { ConvexRootProvider } from '@/lib/convex/provider';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { RootErrorBoundary } from '@/components/core/root-error-boundary';
import { DialogLayerToaster, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useDialogSubmitHotkey } from '@/hooks/core/dialog-submit-hotkey';
import { GlobalInitializer } from '@/stores/global';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { installGlobalFormErrorFocus } from '@/utils/common/global-form-error-focus';
import { THEME_STORAGE_KEY } from '@/utils/common/theme-storage';

const loadSignOutConfirmationDialogModule = () =>
  import('@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog');

const LazySignOutConfirmationDialog = lazy(() =>
  loadSignOutConfirmationDialogModule().then((module) => ({
    default: module.SignOutConfirmationDialog
  }))
);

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
  const isSignOutConfirmationOpen = useUnsavedChangesStore(
    (state) => state.isConfirmDialogOpen
  );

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
              <QueryClientProvider client={queryClient}>
                <GlobalDialogSubmitHotkey />
                <GlobalFormErrorFocus />
                <ConvexAuthActionRegistrar />
                <GlobalInitializer />
                <Toaster />
                <DialogLayerToaster />
                <DeferredLazyRender
                  isOpen={isSignOutConfirmationOpen}
                  keepMountedAfterOpen
                  preloadAfterIdle
                  preloadModule={loadSignOutConfirmationDialogModule}
                  warmMountAfterIdle
                >
                  <LazySignOutConfirmationDialog />
                </DeferredLazyRender>
                <RootErrorBoundary>{props.children}</RootErrorBoundary>
              </QueryClientProvider>
            </ConvexRootProvider>
          </I18nProvider>
        </ThemeProvider>
      </TooltipProvider>
    </HotkeysProvider>
  );
}
