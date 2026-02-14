import { signUpSearchSchema } from '@/schemas/routes/_auth/sign-up';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/_auth/sign-up')({
  component: lazyRouteComponent(
    () => import('@/pages/_auth/sign-up'),
    'SignUpPage'
  ),
  validateSearch: signUpSearchSchema
});
