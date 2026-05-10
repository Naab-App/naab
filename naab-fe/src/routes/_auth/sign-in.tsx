import { signInSearchSchema } from '@/schemas/routes/_auth/sign-in';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/sign-in')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/sign-in'),
    'SignInPage'
  ),
  validateSearch: signInSearchSchema
});
