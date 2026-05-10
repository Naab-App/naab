import { useTranslation } from 'react-i18next';
import { PermissionHeader } from '@/components/pages/_app/staff-detail/permission-header';
import { PermissionMatrix } from '@/components/pages/_app/staff-detail/permission-matrix';
import { Skeleton } from '@/components/ui/skeleton';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface PermissionPanelProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionPanel(props: PermissionPanelProps) {
  const { t } = useTranslation();
  const staffDetail = props.staffDetail;
  const isOwner = staffDetail.selectedMember?.role === 'owner';

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background-base">
      <PermissionHeader staffDetail={staffDetail} />
      <div className="flex min-h-0 flex-1 flex-col overflow-auto">
        {staffDetail.isLoading ? (
          <div className="flex flex-col gap-3 px-3 py-4 md:px-6">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : !staffDetail.selectedMember ? (
          <div className="px-3 py-12 text-center text-text-tertiary md:px-6">
            {t('staffPermissions.selectMemberToEdit')}
          </div>
        ) : isOwner ? (
          <div className="px-3 py-12 text-center md:px-6">
            <p className="text-text-tertiary">
              {t('staffPermissions.ownerHasAllPermissions')}
            </p>
          </div>
        ) : (
          <PermissionMatrix staffDetail={staffDetail} />
        )}
      </div>
    </div>
  );
}
