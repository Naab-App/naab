import { adminUsersSearchSchema } from '@/schemas/routes/_admin/users';
import { createFileRoute } from '@tanstack/react-router';
import { AdminUsersPage } from '@/pages/_admin/users';
import { guardSuperAdminRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_admin/users')({
  beforeLoad: async () => {
    await guardSuperAdminRoute('/users');
  },
  component: AdminUsersPage,
  validateSearch: adminUsersSearchSchema
});
