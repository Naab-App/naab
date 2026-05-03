import { PermissionList } from '@/components/pages/_app/staff-detail/permission-list';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface PermissionMatrixProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionMatrix(props: PermissionMatrixProps) {
  return <PermissionList staffDetail={props.staffDetail} />;
}
