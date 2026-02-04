import { useCallback } from 'react';

import { api } from '@/api';
import { ImageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AppointmentDetailsStep } from '@/components/common/appointment-details-dialog/appointment-details-step';
import { TruncateText } from '@/components/common';
import {
  StepsDialog,
  StepsDialogBodyWithIndexProvider,
  StepsDialogContent,
  StepsDialogStep,
  useStepsDialog
} from '@/components/common/steps-dialog';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useAppointmentDetailsDialog } from '@/hooks/common/appointment-details-dialog';
import { type PaymentDialogPayload, useDialogsStore } from '@/stores/dialogs';

function AppointmentDetailsStepContainer(props: {
  canViewAttachments: boolean;
}) {
  const { t } = useTranslation();
  const { goNext } = useStepsDialog();
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;
  const openFn = useDialogsStore((state) => state.open);
  const invoicesQuery = api.invoices.hooks.useGetInvoices(undefined, {
    enabled: false
  });

  const handleOpenInvoice = useCallback(async () => {
    if (!appointment?.invoiceId) {
      return;
    }
    const cachedInvoice = invoicesQuery.data?.data.find(
      (item) => item.id === appointment.invoiceId
    );
    if (cachedInvoice) {
      appointmentDetails.close();
      openFn('payment', {
        invoice: cachedInvoice,
        source: 'appointments',
        appointmentDetails: appointment,
        defaultStep: 0
      } as PaymentDialogPayload);
      return;
    }
    const refreshed = await invoicesQuery.refetch();
    const fetchedInvoice = refreshed.data?.data.find(
      (item) => item.id === appointment.invoiceId
    );
    if (fetchedInvoice) {
      appointmentDetails.close();
      openFn('payment', {
        invoice: fetchedInvoice,
        source: 'appointments',
        appointmentDetails: appointment,
        defaultStep: 0
      } as PaymentDialogPayload);
    }
  }, [appointmentDetails, invoicesQuery, openFn, appointment]);

  if (!appointment) return null;

  const dialogTitle =
    appointment.title || t('appointmentDetails.defaultTitle' as never);

  return (
    <AppointmentDetailsStep
      appointment={appointment}
      title={dialogTitle}
      onOpenInvoice={handleOpenInvoice}
      onOpenAttachments={props.canViewAttachments ? goNext : undefined}
      onNotesUpdated={(notes) => {
        appointmentDetails.open({ ...appointment, notes });
      }}
      showAttachmentsNav={props.canViewAttachments}
      showBackButton={false}
    />
  );
}

function AttachmentsStep() {
  const { t } = useTranslation();
  const { goPrevious } = useStepsDialog();
  const appointment = useDialogsStore((s) => s.getData('appointmentDetails'));
  const patientId = appointment?.patientId;

  const attachmentsQuery =
    api.patientAttachments.hooks.useGetPatientAttachments(
      { patientId: patientId ?? '' },
      { enabled: !!patientId }
    );

  const attachments = attachmentsQuery.data?.data ?? [];
  const isLoading = attachmentsQuery.isLoading;
  const isEmpty = !isLoading && attachments.length === 0;

  return (
    <StepsDialogStep
      title={t('patientAttachments.title' as never)}
      icon={ImageIcon}
      iconWeight="duotone"
      hideFooter
      showBackButton
      onBack={goPrevious}
      isLoading={isLoading}
    >
      <div className="px-6 py-4 min-h-[200px]">
        {isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImageIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>
                {t('patientAttachments.empty.title' as never)}
              </EmptyTitle>
              <EmptyDescription>
                {t('patientAttachments.empty.description' as never)}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="relative aspect-square rounded-lg overflow-hidden border border-border-subtle group"
              >
                <img
                  src={attachment.thumbnailUrl || attachment.url}
                  alt={attachment.filename}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <TruncateText className="text-white text-xs font-medium px-2">
                    {attachment.filename}
                  </TruncateText>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StepsDialogStep>
  );
}

export function AppointmentDetailsDialog() {
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canViewAttachments =
    isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);

  if (!appointment) return null;

  return (
    <StepsDialog
      key={`appointment-${appointment.id}`}
      defaultStep={0}
      open={appointmentDetails.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          appointmentDetails.close();
        }
      }}
    >
      <StepsDialogContent className="sm:max-w-[500px]" showCloseButton>
        <StepsDialogBodyWithIndexProvider>
          <AppointmentDetailsStepContainer
            canViewAttachments={canViewAttachments}
          />
          {canViewAttachments && <AttachmentsStep />}
        </StepsDialogBodyWithIndexProvider>
      </StepsDialogContent>
    </StepsDialog>
  );
}
