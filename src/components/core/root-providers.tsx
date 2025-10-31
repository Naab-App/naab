import { type ReactNode } from 'react';

import { I18nProvider } from '@/integrations/i18n';
import { GoogleOAuthProvider } from '@react-oauth/google';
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
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
        <I18nProvider>
          <GlobalInitializer />
          <QueryClientProvider client={queryClient}>
            {children}
          </QueryClientProvider>
        </I18nProvider>
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
}

export default { getContext, Provider };
