import type { ReactNode } from 'react';
import { Provider as I18nProvider } from '@/integrations/i18n/root-provider';
import { Provider as TanstackQueryProvider } from '@/integrations/tanstack-query/root-provider';
import { MotionConfig } from 'motion/react';
import { ThemeProvider } from 'next-themes';
import { SignOutConfirmationDialog } from '@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GlobalInitializer } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const THEME_STORAGE_KEY = 'dms-theme';

interface RootProvidersProps {
  children: ReactNode;
}

export function RootProviders(props: RootProvidersProps) {
  const reduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
  );

  const reducedMotionValue = reduceMotion ? 'always' : 'user';

  return (
    <MotionConfig reducedMotion={reducedMotionValue}>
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
              {props.children}
            </TanstackQueryProvider>
          </I18nProvider>
        </ThemeProvider>
      </TooltipProvider>
    </MotionConfig>
  );
}
