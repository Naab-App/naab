import { useEffect, useState } from 'react';

import { appointments, appointmentsKeys } from '@/api/appointments';
import {
  CalendarIcon,
  CaretRightIcon,
  ClockIcon,
  ImageIcon,
  NoteIcon,
  PencilSimpleIcon,
  ReceiptIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import {
  StepsDialogStep,
  useStepsDialog
} from '@/components/common/steps-dialog';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { useAppointmentDetailsDialog } from '@/hooks/common/appointment-details-dialog';
import type { AppointmentDetails } from '@/stores/appointment-details-dialog';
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
  const updateAppointment = appointments.useUpdateAppointment();

  useEffect(() => {
    if (open) {
      setNotes(props.initialNotes);
    }
  }, [open, props.initialNotes]);

  const handleSave = () => {
    updateAppointment.mutate(
      {
        appointmentId: props.appointmentId,
        body: { notes }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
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
        <div className="flex flex-col gap-2">
          <div className="space-y-2">
            <p className="text-sm font-medium text-text-primary">
              {t('appointmentDetails.editNotes' as never)}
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
          </div>
          <Button
            onClick={handleSave}
            disabled={updateAppointment.isPending}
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
    <div className="border-b border-border-subtle">
      <button
        type="button"
        className="w-full px-4 py-3 h-14 flex items-center justify-between cursor-pointer hover:bg-background-surface/50 transition-colors"
        onClick={props.onOpen ?? goNext}
      >
        <div className="flex items-center gap-2">
          <ImageIcon className="size-4 text-text-secondary" weight="duotone" />
          <span className="text-sm font-medium text-text-primary">
            {t('appointmentDetails.attachments' as never)}
          </span>
        </div>
        <CaretRightIcon className="size-4 text-text-secondary rtl:rotate-180" />
      </button>
    </div>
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
  const hasInvoice = !!props.appointment.invoiceId;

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
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-lg">
              {appointmentDetails.getPatientInitials(
                props.appointment.patientName
              )}
            </div>
            <div className="flex-1">
              <p className="text-xs text-text-secondary mb-0.5">
                {t('appointmentDetails.patientName' as never)}
              </p>
              <p className="text-lg font-semibold text-text-primary">
                {props.appointment.patientName}
              </p>
            </div>
          </div>
        </div>
        <div className="px-6 py-3 border-b border-border-subtle bg-background-surface/30">
          <div className="flex items-center gap-2">
            <NoteIcon className="size-4 text-text-secondary" />
            <p className="flex-1 text-sm text-text-secondary italic">
              &ldquo;
              {props.appointment.notes ||
                t('appointmentDetails.noNotes' as never)}
              &rdquo;
            </p>
            <NotesPopover
              initialNotes={props.appointment.notes || ''}
              appointmentId={String(props.appointment.id)}
              onNotesUpdated={props.onNotesUpdated}
            />
          </div>
        </div>
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <UserIcon
                  className="size-5 text-text-secondary"
                  weight="duotone"
                />
              </div>
              <div>
                <p className="text-[10px] text-text-tertiary uppercase tracking-wide">
                  {t('appointmentDetails.dentist' as never)}
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {props.appointment.user.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <ClockIcon
                  className="size-5 text-text-secondary"
                  weight="duotone"
                />
              </div>
              <div>
                <p className="text-[10px] text-text-tertiary uppercase tracking-wide">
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
        {/* <div className="px-6 py-3 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ReceiptIcon className="size-4 text-text-secondary" />
            <span className="text-sm text-text-primary">
              {t('appointmentDetails.invoice' as never)}
            </span>
            {hasInvoice && props.appointment.invoiceStatus && (
              <span
                className={cn(
                  'text-[10px] font-semibold px-2 py-0.5 rounded uppercase',
                  appointmentDetails.invoiceStatusColors[
                    props.appointment.invoiceStatus
                  ]
                )}
              >
                {
                  appointmentDetails.invoiceStatusLabels[
                    props.appointment.invoiceStatus
                  ]
                }
              </span>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs gap-1.5"
            onClick={props.onOpenInvoice}
            disabled={!hasInvoice}
          >
            <ReceiptIcon className="size-4" />
            {hasInvoice
              ? t('appointmentDetails.openInvoice' as never)
              : t('appointmentDetails.noInvoice' as never)}
          </Button>
        </div> */}
        {props.showAttachmentsNav ? (
          <AttachmentsNavButton onOpen={props.onOpenAttachments} />
        ) : null}
      </div>
    </StepsDialogStep>
  );
}
