import { signUpSearchSchema } from '@/schemas/routes/_auth/sign-up';
import { createFileRoute } from '@tanstack/react-router';

import { SignUpPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/sign-up')({
  component: SignUpPage,
  validateSearch: signUpSearchSchema,
  staticData: {
    isAuthRoute: true
  }
});
