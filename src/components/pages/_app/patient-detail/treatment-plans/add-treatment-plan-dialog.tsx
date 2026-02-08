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
  DialogStackOverlay,
  useDialogStack
} from '@/components/vendor/kibo-ui/dialog-stack';
import type { UseAddTreatmentPlanDialogHook } from '@/hooks/pages/_app/patient-detail/add-treatment-plan-dialog';
import type { UseTreatmentPlanTeethDialogHook } from '@/hooks/pages/_app/patient-detail/treatment-plan-teeth-dialog';
import { useTreatmentPlanTeethDialog } from '@/hooks/pages/_app/patient-detail/treatment-plan-teeth-dialog';

interface AddTreatmentPlanDialogProps {
  dialog: UseAddTreatmentPlanDialogHook;
}

interface DialogContentProps {
  dialog: UseAddTreatmentPlanDialogHook;
  teethDialog: UseTreatmentPlanTeethDialogHook;
}

function DialogContent(props: DialogContentProps) {
  const { t } = useTranslation();
  const { setActiveIndex } = useDialogStack();
  const dialogTitle = props.dialog.isEditMode
    ? t('patientDetail.treatmentPlanDialog.editTitle')
    : t('patientDetail.treatmentPlanDialog.title');
  const dialogIcon = props.dialog.isEditMode ? PencilSimpleIcon : StethoscopeIcon;
  const visitsErrors = props.dialog.form.formState.errors.visits;
  const hasVisitsError =
    props.dialog.form.formState.submitCount > 0 &&
    visitsErrors !== undefined &&
    Object.keys(visitsErrors).length > 0;
  const isSaveDisabled = props.dialog.showPatientSelect && !props.dialog.hasPatientSelected;
  const teethDialogTitle =
    props.teethDialog.visitIndex !== null
      ? `${t('patientDetail.treatmentPlanDialog.teethDiagram')} • ${t(
          'patientDetail.treatmentPlanDialog.visitNumber',
          { number: props.teethDialog.visitIndex + 1 }
        )}`
      : t('patientDetail.treatmentPlanDialog.teethDiagram');
  const handleSetupMultipleVisits = () => {
    props.dialog.initializeVisits();
  };
  const handleCloseDialog = () => {
    props.dialog.closeDialog();
  };
  const handleConfirmVisits = () => {
    props.dialog.confirmVisits();
  };
  const handleSave = async () => {
    const step1Fields = props.dialog.showPatientSelect
      ? (['patientId', 'name', 'branchId'] as const)
      : (['name', 'branchId'] as const);
    const step1Valid = await props.dialog.form.trigger(step1Fields);
    if (step1Valid) {
      const visitsValid = await props.dialog.form.trigger('visits');
      if (!visitsValid) {
        props.dialog.initializeVisits();
        setActiveIndex(1);
        return;
      }
    }
    props.dialog.onSubmit();
  };
  return (
    <DialogStackBody>
      <DialogStackWrapper
        index={0}
        title={dialogTitle}
        icon={dialogIcon}
        isLoading={props.dialog.isSubmitting}
        showBackButton={true}
        backLabel={t('patientDetail.treatmentPlanDialog.cancelButton')}
        onBack={handleCloseDialog}
        nextLabel={t('patientDetail.treatmentPlanDialog.saveButton')}
        nextDisabled={isSaveDisabled}
        onNext={handleSave}
      >
        <StepBasicInfo
          form={props.dialog.form}
          visitsConfirmed={props.dialog.visitsConfirmed}
          isSubmitting={props.dialog.isSubmitting}
          branches={props.dialog.branches}
          isBranchesLoading={props.dialog.isBranchesLoading}
          hasVisitsError={hasVisitsError}
          onSetupMultipleVisits={handleSetupMultipleVisits}
          onEditVisits={handleSetupMultipleVisits}
          onRemoveVisits={props.dialog.clearVisits}
          showPatientSelect={props.dialog.showPatientSelect}
          patients={props.dialog.patients}
          isPatientsLoading={props.dialog.isPatientsLoading}
          showCreateInvoice={props.dialog.showCreateInvoice}
        />
      </DialogStackWrapper>
      <DialogStackWrapper
        index={1}
        title={t('patientDetail.treatmentPlanDialog.multipleVisitsTitle')}
        icon={CalendarCheckIcon}
        isLoading={props.dialog.isSubmitting}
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
            onClick={props.dialog.addVisit}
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
          form={props.dialog.form}
          visits={props.dialog.visits}
          onRemoveVisit={props.dialog.removeVisit}
          onMoveVisit={props.dialog.moveVisit}
          onOpenTeethDialog={props.teethDialog.openForVisit}
          dentists={props.dialog.dentists}
          defaultDentistId={props.dialog.defaultDentistId}
          isDentistRole={props.dialog.isDentistRole}
        />
      </DialogStackWrapper>
      <DialogStackWrapper
        index={2}
        title={teethDialogTitle}
        icon={ToothIcon}
        isLoading={props.dialog.isSubmitting}
        showBackButton={true}
        backLabel={t('patientDetail.treatmentPlanDialog.backButton')}
        backAsStackPrevious={true}
        nextLabel={t('patientDetail.teethSchema.done')}
        nextAsStackPrevious={true}
      >
        <StepTeethDiagram teethDialog={props.teethDialog} />
      </DialogStackWrapper>
    </DialogStackBody>
  );
}

export function AddTreatmentPlanDialog(props: AddTreatmentPlanDialogProps) {
  const teethDialog = useTreatmentPlanTeethDialog({ form: props.dialog.form });
  const handleConfirmVisits = () => {
    props.dialog.confirmVisits();
  };
  return (
    <Form form={props.dialog.form} onSubmit={props.dialog.onSubmit}>
      <DialogStack
        open={props.dialog.isOpen}
        onOpenChange={(open) => {
          if (!open && props.dialog.isOpen) {
            props.dialog.closeDialog();
          }
        }}
        onOverlayBack={(activeIndex) => {
          if (activeIndex === 1) {
            handleConfirmVisits();
          }
        }}
        clickable
      >
        <DialogStackOverlay />
        <DialogContent dialog={props.dialog} teethDialog={teethDialog} />
      </DialogStack>
    </Form>
  );
}
