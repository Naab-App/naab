import { EnvelopeSimpleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import type { SelectClinicHook } from '@/hooks/pages/_auth/select-clinic';

interface AcceptInvitationDialogProps {
  acceptInvitationDialog: SelectClinicHook['acceptInvitationDialog'];
}

export function AcceptInvitationDialog(props: AcceptInvitationDialogProps) {
  const { t } = useTranslation();
  const dialog = props.acceptInvitationDialog;
  const item = dialog.item;
  const description = item
    ? t('selectClinic.acceptInvitationDialog.description', {
        clinicName: item.name,
        role: item.role ? t(`staff.roles.${item.role}`) : ''
      })
    : '';

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          dialog.close();
        }
      }}
      title={t('selectClinic.acceptInvitationDialog.title')}
      description={description}
      icon={EnvelopeSimpleIcon}
      isLoading={dialog.isAccepting}
      onConfirm={dialog.confirm}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('selectClinic.acceptInvitationDialog.confirmButton')}
      confirmVariant="primary"
      confirmDisabled={dialog.isAccepting}
    />
  );
}
