import { adminUsersSearchSchema } from '@/schemas/routes/_admin/users';
import { createFileRoute } from '@tanstack/react-router';
import { AdminUsersPage } from '@/pages/_admin/users';
import {
  createStaticRouteDataLoader,
  staticRouteDataLoaderDeps
} from '@/utils/core/route-data-warmup';
import { guardSuperAdminRoute } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_admin/users')({
  beforeLoad: async () => {
    await guardSuperAdminRoute('/users');
  },
  component: AdminUsersPage,
  loader: createStaticRouteDataLoader('/users'),
  loaderDeps: staticRouteDataLoaderDeps,
  validateSearch: adminUsersSearchSchema
});
