import type { ReactNode } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { Sentry } from '@/integrations/sentry';
import { Provider as TanstackQueryProvider } from '@/integrations/tanstack-query/root-provider';
import { HotkeysProvider } from '@tanstack/react-hotkeys';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from 'next-themes';
import { ConnectionCheckOverlay } from '@/components/core/connection-check-overlay';
import { SentryErrorFallback } from '@/components/core/sentry-error-fallback';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GlobalInitializer } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';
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

export function RootProviders(props: RootProvidersProps) {
  const reduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
  );

  const reducedMotionValue = reduceMotion ? 'always' : 'user';

  return (
    <Sentry.ErrorBoundary fallback={SentryErrorFallback} showDialog>
      <MotionConfig reducedMotion={reducedMotionValue}>
        <HotkeysProvider defaultOptions={HOTKEY_DEFAULT_OPTIONS}>
          <TooltipProvider delay={0}>
            <ThemeProvider
              attribute="class"
              defaultTheme="light"
              enableSystem
              disableTransitionOnChange
              storageKey={THEME_STORAGE_KEY}
            >
              <I18nProvider>
                <TanstackQueryProvider>
                  <GlobalInitializer />
                  <SignOutConfirmationDialog />
                  <ConnectionCheckOverlay />
                  {props.children}
                </TanstackQueryProvider>
              </I18nProvider>
            </ThemeProvider>
          </TooltipProvider>
        </HotkeysProvider>
      </MotionConfig>
    </Sentry.ErrorBoundary>
  );
}
