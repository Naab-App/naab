import { ArrowRightIcon, UserSwitchIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { TruncateText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { useDialogsStore } from '@/stores/dialogs';
import { cn } from '@/utils/common';

interface TransferAppointmentDialogProps {
  onConfirm: () => void;
}

export function TransferAppointmentDialog(
  props: TransferAppointmentDialogProps
) {
  const { t } = useTranslation();
  const isOpen = useDialogsStore((state) =>
    state.isOpen('transferAppointment')
  );
  const transferData = useDialogsStore((state) =>
    state.getData('transferAppointment')
  );
  const extras = useDialogsStore((state) =>
    state.getExtras('transferAppointment')
  );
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
        <div className="flex items-center justify-center gap-4">
          <DoctorCard
            name={fromDoctor.name}
            specialty={fromDoctor.specialty}
            avatar={fromDoctor.avatar}
            color={fromDoctor.color}
            label={t('reservations.transferDialog.from')}
          />
          <div className="flex items-center justify-center size-8 rounded-full bg-primary/10">
            <ArrowRightIcon
              weight="bold"
              className="size-4 text-primary rtl:rotate-180"
            />
          </div>
          <DoctorCard
            name={toDoctor.name}
            specialty={toDoctor.specialty}
            avatar={toDoctor.avatar}
            color={toDoctor.color}
            label={t('reservations.transferDialog.to')}
            isTarget
          />
        </div>
      </div>
    </DialogWrapper>
  );
}

interface DoctorCardProps {
  name: string;
  specialty: string;
  avatar: string | null;
  color: string;
  label: string;
  isTarget?: boolean;
}

function DoctorCard(props: DoctorCardProps) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col items-center gap-2.5 rounded-xl border px-3 py-4 transition-colors',
        props.isTarget
          ? 'border-primary/30 bg-primary/5'
          : 'border-border-default bg-background-surface/50'
      )}
    >
      <div className="relative">
        <UserAvatar
          name={props.name}
          imageUrl={props.avatar}
          size="xl"
          className="ring-2 ring-background"
          style={{ backgroundColor: props.color }}
        />
        <div
          className="absolute -bottom-0.5 -end-0.5 size-4 rounded-full border-2 border-background"
          style={{ backgroundColor: props.color }}
        />
      </div>
      <div className="flex flex-col items-center gap-0.5 text-center min-w-0 w-full">
        <TruncateText
          as="p"
          className="text-sm font-medium text-text-primary max-w-full"
        >
          {props.name}
        </TruncateText>
        <TruncateText
          as="p"
          className="text-xs text-text-tertiary max-w-full"
        >
          {props.specialty}
        </TruncateText>
      </div>
      <span
        className={cn(
          'text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full',
          props.isTarget
            ? 'bg-primary/10 text-primary'
            : 'bg-background-elevated text-text-tertiary'
        )}
      >
        {props.label}
      </span>
    </div>
  );
}
