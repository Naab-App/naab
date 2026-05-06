import { AdminUsersTable } from '@/components/pages/_admin/users';
import { useAdminUsersPage } from '@/hooks/pages/_admin/users-page';

export function AdminUsersPage() {
  const adminUsersPage = useAdminUsersPage();

  return <AdminUsersTable {...adminUsersPage} />;
}
