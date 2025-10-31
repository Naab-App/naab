import { createFileRoute } from '@tanstack/react-router';

import { SignUpPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/sign-up')({
  component: SignUpPage,
  staticData: {
    isAuthRoute: true
  }
});
