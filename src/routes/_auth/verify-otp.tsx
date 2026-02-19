import { verifyOtpSearchSchema } from '@/schemas/routes/_auth/verify-otp';
import {
  createFileRoute,
  lazyRouteComponent,
  redirect
} from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/verify-otp')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/verify-otp'),
    'VerifyOtpPage'
  ),
  validateSearch: verifyOtpSearchSchema,
  beforeLoad: ({ search }) => {
    const isTwoFactorFlow = search.type === 'two-factor';
    const willRedirect = !search.email && !isTwoFactorFlow;
    if (willRedirect) {
      throw redirect({ to: '/sign-in' });
    }
  }
});
