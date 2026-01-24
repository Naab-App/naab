import { setNewPasswordSearchSchema } from '@/schemas/routes/_auth/set-new-password';
import { createFileRoute, redirect } from '@tanstack/react-router';

import { SetNewPasswordPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/set-new-password')({
  component: SetNewPasswordPage,
  validateSearch: setNewPasswordSearchSchema,
  beforeLoad: ({ search }) => {
    if (!search.email || !search.otp) {
      throw redirect({ to: '/forgot-password' });
    }
  },
  staticData: {
    noProtection: true
  }
});
