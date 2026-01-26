import { signInSearchSchema } from '@/schemas/routes/_auth/sign-in';
import { createFileRoute } from '@tanstack/react-router';

import { SignInPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/sign-in')({
  component: SignInPage,
  validateSearch: signInSearchSchema,
  staticData: {
    isAuthRoute: true
  }
});
