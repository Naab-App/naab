import { createFileRoute } from '@tanstack/react-router';

import { AuthLayout } from '@/components/pages/_auth/auth-layout';

export const Route = createFileRoute('/_auth')({
  component: AuthLayout
});
