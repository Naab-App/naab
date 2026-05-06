import { adminUsersSearchSchema } from '@/schemas/routes/_admin/users';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';
import { guardSuperAdminRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_admin/users')({
  beforeLoad: async () => {
    await guardSuperAdminRoute('/users');
  },
  component: lazyRouteComponent(
    () => import('@/pages/_admin/users'),
    'AdminUsersPage'
  ),
  validateSearch: adminUsersSearchSchema
});
