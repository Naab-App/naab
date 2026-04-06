import type { ReactNode } from 'react';
import { lazy, Suspense } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { Provider as TanstackQueryProvider } from '@/integrations/tanstack-query/root-provider';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from 'next-themes';
import { ConnectionCheckOverlay } from '@/components/core/connection-check-overlay';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GlobalInitializer } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { THEME_STORAGE_KEY } from '@/utils/common/theme-storage';

const LazySentryRootBoundary = lazy(() =>
  import('@/components/core/sentry-root-boundary').then((m) => ({
    default: m.SentryRootBoundary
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

export function RootProviders(props: RootProvidersProps) {
  const reduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
  );

  const reducedMotionValue = reduceMotion ? 'always' : 'user';

  return (
    <Suspense fallback={<>{props.children}</>}>
      <LazySentryRootBoundary>
        <MotionConfig reducedMotion={reducedMotionValue}>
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
                  <TanstackQueryProvider>
                    <GlobalInitializer />
                    <Toaster />
                    <SignOutConfirmationDialog />
                    <ConnectionCheckOverlay />
                    {props.children}
                  </TanstackQueryProvider>
                </I18nProvider>
              </ThemeProvider>
            </TooltipProvider>
          </HotkeysProvider>
        </MotionConfig>
      </LazySentryRootBoundary>
    </Suspense>
  );
}
