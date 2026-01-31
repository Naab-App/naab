import { WarningIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import type { UseDeleteTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/delete-treatment-plan-dialog';

interface DeleteTreatmentPlanDialogProps {
  deleteTreatmentPlanDialog: UseDeleteTreatmentPlanDialogHook;
}

export function DeleteTreatmentPlanDialog(
  props: DeleteTreatmentPlanDialogProps
) {
  const { t } = useTranslation();
  const treatmentPlan = props.deleteTreatmentPlanDialog.selectedTreatmentPlan;
  const treatmentPlanTitle = treatmentPlan?.title ?? '';
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      props.deleteTreatmentPlanDialog.closeDialog();
    }
  };
  return (
    <DialogWrapper
      open={props.deleteTreatmentPlanDialog.isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.treatmentPlansTable.delete.title')}
      description={t('patientDetail.treatmentPlansTable.delete.description', {
        title: treatmentPlanTitle
      })}
      icon={WarningIcon}
      isLoading={props.deleteTreatmentPlanDialog.isDeleting}
      showCloseButton={!props.deleteTreatmentPlanDialog.isDeleting}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('patientDetail.treatmentPlansTable.delete.confirmButton')}
      confirmVariant="destructive"
      onConfirm={props.deleteTreatmentPlanDialog.confirmDelete}
    >
      <div className="px-6 -mt-3">
        <p className="text-sm text-text-secondary">
          {t('patientDetail.treatmentPlansTable.delete.warning')}
        </p>
      </div>
    </DialogWrapper>
  );
}
