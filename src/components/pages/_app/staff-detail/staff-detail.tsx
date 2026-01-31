import { UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail';

import { PermissionPanel } from './permission-panel';
import { StaffListPanel } from './staff-list-panel';

interface StaffDetailProps {
  staffDetail: UseStaffDetailHook;
}

export function StaffDetail(props: StaffDetailProps) {
  const { t } = useTranslation();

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
