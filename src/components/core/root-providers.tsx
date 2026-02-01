import { type ReactNode, useState } from 'react';

import { I18nProvider } from '@/integrations/i18n';
import {
  Provider as TanstackQueryProvider,
  getContext as getTanstackQueryContext
} from '@/integrations/tanstack-query/root-provider';
import { ThemeProvider } from 'next-themes';

import { SignOutConfirmationDialog } from '@/components/common/sign-out-confirmation-dialog';
import { TooltipProvider } from '@/components/ui/tooltip';
import { GlobalInitializer } from '@/stores/global';

export const getContext = getTanstackQueryContext;

interface RootProvidersProps {
  children: ReactNode;
}

const { queryClient } = getContext();

export function RootProviders(props: RootProvidersProps) {
  const [themeStorageKey] = useState(() => {
    if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
      return `dms-theme-${window.crypto.randomUUID()}`;
    }

    return `dms-theme-${Math.random().toString(36).slice(2)}`;
  });

  return (
    <TooltipProvider delay={0}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey={themeStorageKey}
      >
        <I18nProvider>
          <TanstackQueryProvider queryClient={queryClient}>
            <GlobalInitializer />
            <SignOutConfirmationDialog />
            {props.children}
          </TanstackQueryProvider>
        </I18nProvider>
      </ThemeProvider>
    </TooltipProvider>
  );
}
