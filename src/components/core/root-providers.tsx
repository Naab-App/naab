import { type ReactNode } from 'react';

import { I18nProvider } from '@/integrations/i18n';
import {
  Provider as TanstackQueryProvider,
  getContext as getTanstackQueryContext
} from '@/integrations/tanstack-query/root-provider';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ThemeProvider } from 'next-themes';

import { SessionWatcher } from './session-watcher';
import { BulkDeleteDialog } from '@/components/common/bulk-delete-dialog';
import { GlobalInitializer } from '@/stores/global';

// Re-export getContext with optimized QueryClient defaults
export const getContext = getTanstackQueryContext;

interface RootProvidersProps {
  children: ReactNode;
}

// Get the optimized QueryClient instance
const { queryClient } = getContext();

export function RootProviders(props: RootProvidersProps) {
  return (
    <TooltipProvider delay={0}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        storageKey={undefined}
      >
        <I18nProvider>
          <GlobalInitializer />
          <TanstackQueryProvider queryClient={queryClient}>
            <SessionWatcher />
            {props.children}
            <BulkDeleteDialog />
          </TanstackQueryProvider>
        </I18nProvider>
      </ThemeProvider>
    </TooltipProvider>
  );
}
