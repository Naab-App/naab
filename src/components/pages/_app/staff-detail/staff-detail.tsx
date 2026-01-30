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
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 border-b border-border-default bg-background-base">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/staff" className="flex items-center gap-1.5">
                <UsersIcon className="size-4" />
                {t('navigation.staff')}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{t('staffPermissions.title')}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="text-xl font-semibold text-text-primary mt-2">
          {t('staffPermissions.title')}
        </h1>
      </div>
      <div className="flex-1 min-h-0 flex">
        <div className="w-72 shrink-0">
          <StaffListPanel staffDetail={props.staffDetail} />
        </div>
        <div className="flex-1 min-w-0">
          <PermissionPanel staffDetail={props.staffDetail} />
        </div>
      </div>
    </div>
  );
}
