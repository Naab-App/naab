import { type ReactNode } from 'react';

import { I18nProvider } from '@/integrations/i18n';
import {
  getContext as getTanstackQueryContext,
  Provider as TanstackQueryProvider
} from '@/integrations/tanstack-query/root-provider';
import { ThemeProvider } from 'next-themes';

import { BulkDeleteDialog } from '@/components/common/bulk-delete-dialog';
import { GlobalInitializer } from '@/stores/global';

import { SessionWatcher } from './session-watcher';

// Re-export getContext with optimized QueryClient defaults
export const getContext = getTanstackQueryContext;

interface RootProvidersProps {
  children: ReactNode;
}

// Get the optimized QueryClient instance
const { queryClient } = getContext();

export function RootProviders(props: RootProvidersProps) {
  return (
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
  );
}
