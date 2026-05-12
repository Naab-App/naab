import { AdminUsersTable } from '@/components/pages/users-table';
import { useAdminUsersPage } from '@/hooks/pages/_admin/users-page';

export function AdminUsersPage() {
  const adminUsersPage = useAdminUsersPage();

  return <AdminUsersTable {...adminUsersPage} />;
}
