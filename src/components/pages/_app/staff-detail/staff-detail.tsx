import { PermissionPanel } from '@/components/pages/_app/staff-detail/permission-panel';
import { StaffListPanel } from '@/components/pages/_app/staff-detail/staff-list-panel';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface StaffDetailProps {
  staffDetail: UseStaffDetailHook;
}

export function StaffDetail(props: StaffDetailProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="hidden xl:block w-72 shrink-0 h-full">
          <StaffListPanel staffDetail={props.staffDetail} />
        </div>
        <div className="flex-1 min-w-0 h-full">
          <PermissionPanel staffDetail={props.staffDetail} />
        </div>
      </div>
    </div>
  );
}
