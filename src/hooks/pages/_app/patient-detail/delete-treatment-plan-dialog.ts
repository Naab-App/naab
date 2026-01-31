import { useState } from 'react';

import { api } from '@/api';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { handleApiError } from '@/utils/common/handle-api-error';

export type UseDeleteTreatmentPlanDialogHook = ReturnType<
  typeof useDeleteTreatmentPlanDialog
>;

export interface DeleteTreatmentPlanData {
  id: string;
  title: string;
  totalPaid: number;
}

export function useDeleteTreatmentPlanDialog() {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTreatmentPlan, setSelectedTreatmentPlan] =
    useState<DeleteTreatmentPlanData | null>(null);
  const { hasPermission } = usePermissions();
  const canDeleteTreatmentPlans = hasPermission(
    PERMISSIONS.TREATMENT_PLANS_DELETE
  );
  const deleteTreatmentPlanMutation = api.treatmentPlans.useDeleteTreatmentPlan(
    {
      onSuccess: () => {
        toast.success(
          t('patientDetail.treatmentPlansTable.delete.successMessage')
        );
        closeDialog(true);
      }
    }
  );
  const openDialog = (treatmentPlan: DeleteTreatmentPlanData) => {
    if (!canDeleteTreatmentPlans) {
      return;
    }
    if (treatmentPlan.totalPaid > 0) {
      toast.error(
        t('patientDetail.treatmentPlansTable.delete.hasPaymentsTooltip')
      );
      return;
    }
    setSelectedTreatmentPlan(treatmentPlan);
    setIsOpen(true);
  };
  const closeDialog = (force = false) => {
    if (!force && deleteTreatmentPlanMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      setSelectedTreatmentPlan(null);
    }, 300);
  };
  const confirmDelete = async () => {
    if (!selectedTreatmentPlan) {
      return;
    }
    try {
      await deleteTreatmentPlanMutation.mutateAsync(selectedTreatmentPlan.id);
    } catch (error) {
      handleApiError(error);
    }
  };
  const canDeleteTreatmentPlan = (treatmentPlan: DeleteTreatmentPlanData) => {
    if (!canDeleteTreatmentPlans) return false;
    if (treatmentPlan.totalPaid > 0) return false;
    return true;
  };
  return {
    isOpen,
    selectedTreatmentPlan,
    isDeleting: deleteTreatmentPlanMutation.isPending,
    canDeleteTreatmentPlans,
    openDialog,
    closeDialog,
    confirmDelete,
    canDeleteTreatmentPlan
  };
}
