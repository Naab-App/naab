import { useTranslation } from 'react-i18next';

import { Skeleton } from '@/components/ui/skeleton';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail';

import { PermissionHeader } from './permission-header';
import { PermissionMatrix } from './permission-matrix';

interface PermissionPanelProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionPanel(props: PermissionPanelProps) {
  const { t } = useTranslation();
  const staffDetail = props.staffDetail;
  const isOwner = staffDetail.selectedMember?.role === 'owner';

  return (
    <div className="flex flex-col h-full bg-background-base">
      <PermissionHeader staffDetail={staffDetail} />
      <div className="flex-1 min-h-0 overflow-auto">
        <div className="p-6 min-w-max">
          {staffDetail.isLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-24 w-full" />
              ))}
            </div>
          ) : !staffDetail.selectedMember ? (
            <div className="py-12 text-center text-text-tertiary">
              {t('staffPermissions.selectMemberToEdit')}
            </div>
          ) : isOwner ? (
            <div className="py-12 text-center">
              <p className="text-text-tertiary">
                {t('staffPermissions.ownerHasAllPermissions')}
              </p>
            </div>
          ) : (
            <PermissionMatrix
              groups={staffDetail.permissionGroups}
              enabledPermissions={staffDetail.enabledPermissions}
              onTogglePermission={staffDetail.handleTogglePermission}
              disabled={staffDetail.isSaving || isOwner}
            />
          )}
        </div>
      </div>
    </div>
  );
}
