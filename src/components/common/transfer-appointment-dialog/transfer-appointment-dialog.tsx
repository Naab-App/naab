import { UserSwitchIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useDialogsStore } from '@/stores/dialogs';

interface TransferAppointmentDialogProps {
  onConfirm: () => void;
}

export function TransferAppointmentDialog(
  props: TransferAppointmentDialogProps
) {
  const { t } = useTranslation();
  const isOpen = useDialogsStore((state) => state.isOpen('transferAppointment'));
  const transferData = useDialogsStore((state) => state.getData('transferAppointment'));
  const extras = useDialogsStore((state) => state.getExtras('transferAppointment'));
  const closeFn = useDialogsStore((state) => state.close);
  const isTransferring = extras?.isTransferring ?? false;
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      closeFn('transferAppointment');
    }
  };
  const handleConfirm = () => {
    props.onConfirm();
  };
  if (!transferData) {
    return null;
  }
  const { fromDoctor, toDoctor, event } = transferData;
  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('reservations.transferDialog.title')}
      description={t('reservations.transferDialog.description', {
        patientName: event.patientName
      })}
      icon={UserSwitchIcon}
      isLoading={isTransferring}
      showCloseButton={!isTransferring}
      cancelLabel={t('reservations.transferDialog.cancelButton')}
      confirmLabel={t('reservations.transferDialog.confirmButton')}
      confirmVariant="primary"
      onConfirm={handleConfirm}
    >
      <div className="px-6 pb-5 pt-3">
        <div className="flex justify-center mb-5">
          <div className="flex items-center flex-row-reverse">
            <Avatar
              className="size-11 border-2 ring-2 ring-background relative z-10"
              style={{ borderColor: toDoctor.color }}
            >
              <AvatarImage
                src={toDoctor.avatar ?? undefined}
                alt={toDoctor.name}
              />
              <AvatarFallback className="text-sm font-medium">
                {toDoctor.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <Avatar
              className="size-11 border-2 ring-2 ring-background -me-3"
              style={{ borderColor: fromDoctor.color }}
            >
              <AvatarImage
                src={fromDoctor.avatar ?? undefined}
                alt={fromDoctor.name}
              />
              <AvatarFallback className="text-sm font-medium">
                {fromDoctor.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 rounded-lg border border-border-default bg-background-surface/50 px-3.5 py-2.5">
            <div
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: fromDoctor.color }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {fromDoctor.name}
              </p>
            </div>
            <span className="text-xs text-text-tertiary shrink-0">
              {t('reservations.transferDialog.from')}
            </span>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border-default bg-background-surface/50 px-3.5 py-2.5">
            <div
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: toDoctor.color }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-text-primary truncate">
                {toDoctor.name}
              </p>
            </div>
            <span className="text-xs text-text-tertiary shrink-0">
              {t('reservations.transferDialog.to')}
            </span>
          </div>
        </div>
      </div>
    </DialogWrapper>
  );
}
