import { PermissionPanel } from '@/components/pages/_app/staff-detail/permission-panel';
import { StaffListPanel } from '@/components/pages/_app/staff-detail/staff-list-panel';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface StaffDetailProps {
  staffDetail: UseStaffDetailHook;
}

export function StaffDetail(props: StaffDetailProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="hidden h-full w-72 shrink-0 xl:block">
          <StaffListPanel staffDetail={props.staffDetail} />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <PermissionPanel staffDetail={props.staffDetail} />
        </div>
      </div>
    </div>
  );
}
