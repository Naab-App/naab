import { PERMISSION_CATEGORIES } from '@/components/pages/_app/staff-detail/permission-constants';
import { PermissionTable } from '@/components/pages/_app/staff-detail/permission-table';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface PermissionMatrixProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  const { staffDetail } = props;

  return (
    <div className="flex flex-col gap-6">
      {PERMISSION_CATEGORIES.map((category) => (
        <PermissionTable
          key={category.key}
          category={category}
          staffDetail={staffDetail}
        />
      ))}
    </div>
  );
}
