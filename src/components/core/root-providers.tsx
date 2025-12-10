import { type ReactNode } from 'react';

import { I18nProvider } from '@/integrations/i18n';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';

import { GlobalInitializer } from '@/stores/global';

const queryClient = new QueryClient();
export function getContext() {
  return {
    queryClient
  };
}

function Provider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      storageKey={undefined}
    >
      <I18nProvider>
        <GlobalInitializer />
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

export default { getContext, Provider };
