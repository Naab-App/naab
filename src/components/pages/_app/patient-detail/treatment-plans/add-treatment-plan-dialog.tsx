import {
  CalendarCheckIcon,
  PencilSimpleIcon,
  PlusIcon,
  StethoscopeIcon,
  ToothIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { StepBasicInfo } from './step-basic-info';
import { StepMultipleVisits } from './step-multiple-visits';
import { StepTeethDiagram } from './step-teeth-diagram';
import { Form } from '@/components/common';
import { DialogStackWrapper } from '@/components/common/dialog-wrapper';
import { Button } from '@/components/ui/button';
import {
  DialogStack,
  DialogStackBody,
  DialogStackOverlay
} from '@/components/vendor/kibo-ui/dialog-stack';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import { useTreatmentPlanTeethDialog } from '@/hooks/pages/_app/patient-detail/treatment-plan-teeth-dialog';

interface AddTreatmentPlanDialogProps {
  dialog: UseAddTreatmentPlanDialogHook;
}

export function AddTreatmentPlanDialog({
  dialog
}: AddTreatmentPlanDialogProps) {
  const { t } = useTranslation();
  const teethDialog = useTreatmentPlanTeethDialog({ form: dialog.form });
  const dialogTitle = dialog.isEditMode
    ? t('patientDetail.treatmentPlanDialog.editTitle')
    : t('patientDetail.treatmentPlanDialog.title');
  const dialogIcon = dialog.isEditMode ? PencilSimpleIcon : StethoscopeIcon;
  const visitsErrors = dialog.form.formState.errors.visits;
  const hasVisitsError =
    dialog.form.formState.submitCount > 0 &&
    visitsErrors !== undefined &&
    Object.keys(visitsErrors).length > 0;
  const isSaveDisabled = dialog.showPatientSelect && !dialog.hasPatientSelected;

  const teethDialogTitle =
    teethDialog.visitIndex !== null
      ? `${t('patientDetail.treatmentPlanDialog.teethDiagram')} • ${t(
          'patientDetail.treatmentPlanDialog.visitNumber',
          { number: teethDialog.visitIndex + 1 }
        )}`
      : t('patientDetail.treatmentPlanDialog.teethDiagram');

  const handleSetupMultipleVisits = () => {
    dialog.initializeVisits();
  };

  const handleCloseDialog = () => {
    dialog.closeDialog();
  };

  const handleConfirmVisits = () => {
    dialog.confirmVisits();
  };

  return (
    <Form form={dialog.form} onSubmit={dialog.onSubmit}>
      <DialogStack
        open={dialog.isOpen}
        onOpenChange={(open) => {
          if (!open && dialog.isOpen) {
            dialog.closeDialog();
          }
        }}
        onOverlayBack={(activeIndex) => {
          if (activeIndex === 1) {
            handleConfirmVisits();
          } else if (activeIndex === 2) {
            teethDialog.saveSelectedTooth();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogStackBody>
          <DialogStackWrapper
            index={0}
            title={dialogTitle}
            icon={dialogIcon}
            isLoading={dialog.isSubmitting}
            showBackButton={true}
            backLabel={t('patientDetail.treatmentPlanDialog.cancelButton')}
            onBack={handleCloseDialog}
            nextLabel={t('patientDetail.treatmentPlanDialog.saveButton')}
            nextDisabled={isSaveDisabled}
            onNext={() => dialog.onSubmit()}
          >
            <StepBasicInfo
              form={dialog.form}
              visitsConfirmed={dialog.visitsConfirmed}
              isSubmitting={dialog.isSubmitting}
              branches={dialog.branches}
              isBranchesLoading={dialog.isBranchesLoading}
              hasVisitsError={hasVisitsError}
              onSetupMultipleVisits={handleSetupMultipleVisits}
              onEditVisits={handleSetupMultipleVisits}
              onRemoveVisits={dialog.clearVisits}
              showPatientSelect={dialog.showPatientSelect}
              patients={dialog.patients}
              isPatientsLoading={dialog.isPatientsLoading}
              showCreateInvoice={dialog.showCreateInvoice}
            />
          </DialogStackWrapper>
          <DialogStackWrapper
            index={1}
            title={t('patientDetail.treatmentPlanDialog.multipleVisitsTitle')}
            icon={CalendarCheckIcon}
            isLoading={dialog.isSubmitting}
            onHeaderBack={handleConfirmVisits}
            headerAction={
              <Button
                type="button"
                variant="outline"
                size="sm"
                prefixIcon={PlusIcon}
                prefixIconProps={{
                  weight: 'regular',
                  className: '!size-4'
                }}
                onClick={dialog.addVisit}
              >
                {t('patientDetail.treatmentPlanDialog.addNewVisit')}
              </Button>
            }
            showBackButton={true}
            backLabel={t('patientDetail.treatmentPlanDialog.backButton')}
            backAsStackPrevious
            onBack={handleConfirmVisits}
            nextLabel={t('patientDetail.treatmentPlanDialog.saveVisitsButton')}
            nextAsStackPrevious={true}
            onNext={handleConfirmVisits}
          >
            <StepMultipleVisits
              form={dialog.form}
              visits={dialog.visits}
              onRemoveVisit={dialog.removeVisit}
              onMoveVisit={dialog.moveVisit}
              onOpenTeethDialog={teethDialog.openForVisit}
              dentists={dialog.dentists}
              defaultDentistId={dialog.defaultDentistId}
              isDentistRole={dialog.isDentistRole}
            />
          </DialogStackWrapper>
          <DialogStackWrapper
            index={2}
            title={teethDialogTitle}
            icon={ToothIcon}
            isLoading={dialog.isSubmitting}
            showBackButton={true}
            backLabel={t('patientDetail.treatmentPlanDialog.backButton')}
            backAsStackPrevious={true}
            onBack={teethDialog.saveSelectedTooth}
            nextLabel={t('patientDetail.teethSchema.done')}
            nextAsStackPrevious={true}
            onNext={teethDialog.saveSelectedTooth}
          >
            <StepTeethDiagram teethDialog={teethDialog} />
          </DialogStackWrapper>
        </DialogStackBody>
      </DialogStack>
    </Form>
  );
}
