import { useTranslation } from 'react-i18next';

import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail';

import { PermissionGroup } from './permission-group';
import { PermissionHeader } from './permission-header';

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
      <ScrollArea className="flex-1">
        <div className="p-6">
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
            <div className="space-y-4">
              {staffDetail.permissionGroups.map((group) => (
                <PermissionGroup
                  key={group.resource}
                  group={group}
                  enabledPermissions={staffDetail.enabledPermissions}
                  onTogglePermission={staffDetail.handleTogglePermission}
                  disabled={staffDetail.isSaving || isOwner}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
