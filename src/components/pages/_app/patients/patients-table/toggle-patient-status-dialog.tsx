import { ProhibitIcon, UserCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import type { UseTogglePatientStatusDialogHook } from '@/hooks/pages/_app/patients/toggle-patient-status-dialog';

interface TogglePatientStatusDialogProps {
  toggleDialog: UseTogglePatientStatusDialogHook;
}

export function TogglePatientStatusDialog(
  props: TogglePatientStatusDialogProps
) {
  const { t } = useTranslation();

  const titleKey = props.toggleDialog.isDeactivating
    ? 'patients.deactivate.dialogTitle'
    : 'patients.activate.dialogTitle';

  const descriptionKey = props.toggleDialog.isDeactivating
    ? 'patients.deactivate.dialogDescription'
    : 'patients.activate.dialogDescription';

  const confirmKey = props.toggleDialog.isDeactivating
    ? 'patients.deactivate.confirmButton'
    : 'patients.activate.confirmButton';

  const icon = props.toggleDialog.isDeactivating ? ProhibitIcon : UserCheckIcon;

  return (
    <DialogWrapper
      open={props.toggleDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.toggleDialog.closeDialog();
        }
      }}
      title={t(titleKey)}
      description={t(descriptionKey, {
        name: props.toggleDialog.patientName
      })}
      icon={icon}
      isLoading={props.toggleDialog.isLoading}
      showCloseButton={!props.toggleDialog.isLoading}
      cancelLabel={t('common.cancel')}
      confirmLabel={t(confirmKey)}
      confirmVariant={
        props.toggleDialog.isDeactivating ? 'destructive' : 'primary'
      }
      onConfirm={props.toggleDialog.confirmToggle}
    >
      {null}
    </DialogWrapper>
  );
}
