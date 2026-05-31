import {
  BuildingsIcon,
  MagnifyingGlassIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import {
  DialogWrapper,
  useDialog
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { ClinicSubscriptionCard } from '@/components/dialogts/pages/_admin/users/manage-clinic-plan-dialog/clinic-subscription-card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
import type { AdminUser } from '@/hooks/pages/_admin/users';
import { useManageClinicPlanDialog } from '@/hooks/pages/_admin/users/manage-clinic-plan-dialog';
import type { ManageClinicPlanOption } from '@/hooks/pages/_admin/users/manage-clinic-plan-dialog';

interface ManageClinicPlanDialogProps {
  isOpen: boolean;
  user: AdminUser;
  onClose: () => void;
}

interface ManageClinicPlanDialogContentProps {
  managePlanDialog: ReturnType<typeof useManageClinicPlanDialog>;
}

function ManageClinicPlanDialogContent(
  props: ManageClinicPlanDialogContentProps
) {
  const { t } = useTranslation();
  const { isMobile } = useDialog();
  const dialog = props.managePlanDialog;

  const searchInput = dialog.shouldShowSearch ? (
    <Input
      {...(isMobile ? { size: '3xl' as const, variant: 'ghost' as const } : {})}
      className="min-w-0"
      value={dialog.search}
      onChange={(e) => dialog.onSearchChange(e.target.value)}
      placeholder={t('adminUsers.managePlanDialog.searchPlaceholder')}
      prefixIcon={
        <MagnifyingGlassIcon
          className={isMobile ? 'size-5' : 'size-4.5'}
          weight="regular"
        />
      }
      suffixIcon={
        dialog.search ? (
          <IconButton
            variant="ghost"
            size={isMobile ? 'iconSm' : 'iconXs'}
            icon={XIcon}
            iconProps={{
              className: isMobile
                ? 'size-4 text-text-tertiary'
                : 'size-3.5 text-text-tertiary',
              weight: 'bold'
            }}
            tooltip={t('common.tooltips.clear')}
            onClick={() => dialog.onSearchChange('')}
          />
        ) : undefined
      }
    />
  ) : null;

  const renderList = () => {
    if (dialog.isLoading) {
      return (
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner color="primary" size="xs" removePadding />
        </div>
      );
    }

    if (dialog.clinics.length === 0) {
      return (
        <div className="flex items-center justify-center py-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BuildingsIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>
                {dialog.search.trim() && dialog.hasClinics
                  ? t('common.dataTable.criteriaEmptyTitle')
                  : t('adminUsers.managePlanDialog.noClinics')}
              </EmptyTitle>
              <EmptyDescription>
                {dialog.search.trim() && dialog.hasClinics
                  ? t('common.dataTable.criteriaEmptyDescription')
                  : t('adminUsers.managePlanDialog.noClinicsDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      );
    }

    return (
      <div
        className="flex max-h-[min(24rem,60vh)] flex-col gap-3 overflow-x-hidden overflow-y-auto overscroll-contain"
        onWheel={(e) => e.stopPropagation()}
      >
        {dialog.clinics.map((clinic) => {
          const pendingPlan = dialog.pendingPlans[clinic.id];
          const selectedPlan =
            pendingPlan ??
            (clinic.subscription?.plan as ManageClinicPlanOption | null);

          return (
            <ClinicSubscriptionCard
              key={clinic.id}
              clinic={clinic}
              selectedPlan={selectedPlan}
              isDirty={dialog.isDirty(clinic)}
              isProcessing={dialog.isProcessing}
              showAccountTrialControls={
                dialog.accountTrialClinicId === clinic.id
              }
              extendTrialDays={dialog.extendTrialDays}
              canExtendTrial={dialog.canExtendTrial}
              onPlanChange={(plan) => dialog.onPlanChange(clinic.id, plan)}
              onToggleAccess={() => dialog.onToggleClinicAccess(clinic)}
              onExtendTrialDaysChange={dialog.onExtendTrialDaysChange}
              onExtendTrial={dialog.onExtendTrial}
              showAiCredits={props.managePlanDialog.isOpen}
            />
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-y-3">
      {isMobile
        ? searchInput
        : searchInput && <div className="shrink-0 px-4">{searchInput}</div>}
      <div className="overflow-hidden px-4 pb-1">{renderList()}</div>
    </div>
  );
}

export function ManageClinicPlanDialog(props: ManageClinicPlanDialogProps) {
  const { t } = useTranslation();
  const managePlanDialog = useManageClinicPlanDialog(props);

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={managePlanDialog.handleOpenChange}
      title={t('adminUsers.managePlanDialog.title')}
      description={t('adminUsers.managePlanDialog.description', {
        name: managePlanDialog.userName
      })}
      icon={BuildingsIcon}
      maxWidth="md:max-w-[560px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.saveChanges')}
      footerHint={t('adminUsers.managePlanDialog.footerHint')}
      onConfirm={managePlanDialog.handleSave}
      confirmDisabled={!managePlanDialog.canSave}
    >
      <ManageClinicPlanDialogContent managePlanDialog={managePlanDialog} />
    </DialogWrapper>
  );
}
