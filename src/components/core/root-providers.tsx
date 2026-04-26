import type { ReactNode } from 'react';
import { lazy } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { queryClient } from '@/lib/convex/client';
import { ConvexAuthActionRegistrar } from '@/lib/convex/data/auth';
import { ConvexRootProvider } from '@/lib/convex/provider';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig, MotionGlobalConfig } from 'motion/react';
import { ThemeProvider } from 'next-themes';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { SentryRootBoundary } from '@/components/core/sentry-root-boundary';
import { DialogLayerToaster, Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useReducedMotionPreference } from '@/hooks/common/reduced-motion';
import { GlobalInitializer } from '@/stores/global';
import { useUnsavedChangesStore } from '@/stores/unsaved-changes';
import { THEME_STORAGE_KEY } from '@/utils/common/theme-storage';

const LazySignOutConfirmationDialog = lazy(() =>
  import('@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog').then(
    (module) => ({
      default: module.SignOutConfirmationDialog
    })
  )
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

export function RootProviders(props: RootProvidersProps) {
  const reducedMotionPreference = useReducedMotionPreference();
  const isSignOutConfirmationOpen = useUnsavedChangesStore(
    (state) => state.isConfirmDialogOpen
  );

  MotionGlobalConfig.skipAnimations = reducedMotionPreference;

  const reducedMotionValue = reducedMotionPreference ? 'always' : 'never';

  return (
    <MotionConfig
      reducedMotion={reducedMotionValue}
      skipAnimations={reducedMotionPreference}
    >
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
                  <ConvexAuthActionRegistrar />
                  <GlobalInitializer />
                  <Toaster />
                  <DialogLayerToaster />
                  <DeferredLazyRender
                    isOpen={isSignOutConfirmationOpen}
                    keepMountedAfterOpen
                  >
                    <LazySignOutConfirmationDialog />
                  </DeferredLazyRender>
                  <SentryRootBoundary>{props.children}</SentryRootBoundary>
                </QueryClientProvider>
              </ConvexRootProvider>
            </I18nProvider>
          </ThemeProvider>
        </TooltipProvider>
      </HotkeysProvider>
    </MotionConfig>
  );
}
