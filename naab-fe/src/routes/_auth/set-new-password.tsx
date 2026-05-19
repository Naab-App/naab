import {
  clearResetPasswordContext,
  readResetPasswordContext,
  writeResetPasswordContext
} from '@/utils/core/auth/reset-password-context';
import { setNewPasswordSearchSchema } from '@/schemas/routes/_auth/set-new-password';
import { createFileRoute, redirect } from '@tanstack/react-router';
import { SetNewPasswordPage } from '@/pages/_auth/set-new-password';

export const Route = createFileRoute('/_auth/set-new-password')({
  component: SetNewPasswordPage,
  validateSearch: setNewPasswordSearchSchema,
  beforeLoad: ({ search }) => {
    if (search.email && search.otp) {
      writeResetPasswordContext({
        email: search.email,
        otp: search.otp
      });
      throw redirect({
        to: '/set-new-password',
        replace: true
      });
    }

    if (!readResetPasswordContext()) {
      clearResetPasswordContext();
      throw redirect({
        to: '/forgot-password',
        replace: true
      });
    }
  }
});
