import {
  clearResetPasswordContext,
  readResetPasswordContext,
  writeResetPasswordContext
} from '@/lib/auth/reset-password-context';
import { setNewPasswordSearchSchema } from '@/schemas/routes/_auth/set-new-password';
import {
  createFileRoute,
  lazyRouteComponent,
  redirect
} from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/set-new-password')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/set-new-password'),
    'SetNewPasswordPage'
  ),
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
