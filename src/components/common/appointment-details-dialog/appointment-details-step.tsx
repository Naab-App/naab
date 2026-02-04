import { useEffect, useState } from 'react';

import { api } from '@/api';
import {
  CalendarIcon,
  CaretRightIcon,
  ClockIcon,
  ImageIcon,
  NoteIcon,
  PencilSimpleIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { StepsDialogStep, useStepsDialog } from '@/components/common/steps-dialog';
import { TruncateText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { useAppointmentDetailsDialog } from '@/hooks/common/appointment-details-dialog';
import type { AppointmentDetails } from '@/stores/dialogs';
import { cn } from '@/utils/common';

interface NotesPopoverProps {
  initialNotes: string;
  appointmentId: string;
  onNotesUpdated?: (notes: string) => void;
}

function NotesPopover(props: NotesPopoverProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(props.initialNotes);
  const [open, setOpen] = useState(false);
  const updateAppointment = api.appointments.hooks.useUpdateAppointment();

  useEffect(() => {
    if (!open) return;
    const timeoutId = setTimeout(() => {
      setNotes(props.initialNotes);
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [open, props.initialNotes]);

  const handleSave = () => {
    updateAppointment.mutate(
      {
        appointmentId: props.appointmentId,
        body: { notes }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: api.appointments.keys.all });
          props.onNotesUpdated?.(notes);
          setOpen(false);
        }
      }
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="equal"
          className="size-7 text-text-secondary hover:text-primary"
        >
          <PencilSimpleIcon className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-4" align="end">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-medium text-text-primary">
            {t('appointmentDetails.edit' as never)}
          </p>
          <Textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="min-h-[100px] resize-none"
            placeholder={t(
              'patientDetail.editNotesDialog.notesPlaceholder' as never
            )}
            autoFocus
          />
          <Button
            onClick={handleSave}
            disabled={updateAppointment.isPending}
            loading={updateAppointment.isPending}
            className="w-full"
            variant="primary"
          >
            {t('common.save' as never)}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface AttachmentsNavButtonProps {
  onOpen?: () => void;
}

function AttachmentsNavButton(props: AttachmentsNavButtonProps) {
  const { t } = useTranslation();
  const { goNext } = useStepsDialog();

  return (
    <button
      type="button"
      className="w-full px-6 py-4 flex items-center justify-between cursor-pointer transition-colors"
      onClick={props.onOpen ?? goNext}
    >
      <div className="flex items-center gap-3">
        <ImageIcon className="size-5 text-text-secondary" weight="duotone" />
        <span className="text-sm text-text-primary">
          {t('appointmentDetails.attachments' as never)}
        </span>
      </div>
      <CaretRightIcon className="size-4 text-text-tertiary rtl:rotate-180" />
    </button>
  );
}

interface AppointmentDetailsStepProps {
  appointment: AppointmentDetails;
  title: string;
  onOpenInvoice?: () => void;
  onOpenAttachments?: () => void;
  onNotesUpdated?: (notes: string) => void;
  showAttachmentsNav?: boolean;
  showBackButton?: boolean;
  onBack?: () => void;
}

export function AppointmentDetailsStep(props: AppointmentDetailsStepProps) {
  const { t } = useTranslation();
  const appointmentDetails = useAppointmentDetailsDialog();
  const statusLabel =
    appointmentDetails.statusLabels[props.appointment.status] ||
    props.appointment.status;
  const statusVariant =
    {
      registered: 'outline' as const,
      confirmed: 'success' as const,
      cancelled: 'destructive' as const,
      completed: 'secondary' as const
    }[props.appointment.status] || ('outline' as const);

  return (
    <StepsDialogStep
      title={props.title}
      icon={CalendarIcon}
      iconWeight="duotone"
      hideFooter
      showBackButton={props.showBackButton ?? false}
      onBack={props.onBack}
    >
      <div className="flex flex-col">
        <div className="px-6 py-5 border-b border-border-subtle">
          <div className="flex items-center gap-4">
            <UserAvatar name={props.appointment.patientName} size="xl" />
            <div className="flex-1 min-w-0">
              <TruncateText
                as="p"
                className="text-lg font-semibold text-text-primary"
              >
                {props.appointment.patientName}
              </TruncateText>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant={statusVariant} className="text-[10px]">
                  {statusLabel}
                </Badge>
              </div>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <UserIcon
                  className="size-5 text-text-secondary"
                  weight="duotone"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-text-tertiary">
                  {t('appointmentDetails.dentist' as never)}
                </p>
                <TruncateText
                  as="p"
                  className="text-sm font-medium text-text-primary"
                >
                  {props.appointment.user.name}
                </TruncateText>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <ClockIcon
                  className="size-5 text-text-secondary"
                  weight="duotone"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs text-text-tertiary">
                  {t('appointmentDetails.dateAndTime' as never)}
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {appointmentDetails.formatAppointmentDate(props.appointment)}
                </p>
                <p className="text-xs text-text-secondary">
                  {appointmentDetails.formatAppointmentTime(props.appointment)}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="flex items-start gap-3">
            <NoteIcon
              className="size-5 text-text-secondary shrink-0 mt-0.5"
              weight="duotone"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs text-text-tertiary">
                  {t('common.notes' as never)}
                </span>
                <NotesPopover
                  initialNotes={props.appointment.notes || ''}
                  appointmentId={String(props.appointment.id)}
                  onNotesUpdated={props.onNotesUpdated}
                />
              </div>
              <p
                className={cn(
                  'text-sm',
                  props.appointment.notes
                    ? 'text-text-primary'
                    : 'text-text-tertiary italic'
                )}
              >
                {props.appointment.notes ||
                  t('appointmentDetails.noNotes' as never)}
              </p>
            </div>
          </div>
        </div>
        {props.showAttachmentsNav && (
          <AttachmentsNavButton onOpen={props.onOpenAttachments} />
        )}
      </div>
    </StepsDialogStep>
  );
}
