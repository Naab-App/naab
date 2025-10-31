import { createFileRoute } from '@tanstack/react-router';

import { SignInPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/sign-in')({
  component: SignInPage,
  staticData: {
    isAuthRoute: true
  }
});
