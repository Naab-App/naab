import { useCallback } from 'react';

import { api } from '@/api';
import { ImageIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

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
import { AppointmentDetailsStep } from '@/components/common/appointment-details-dialog/appointment-details-step';
import { useAppointmentDetailsDialog } from '@/hooks/common/appointment-details-dialog';
import { useAppointmentDetailsDialogStore } from '@/stores/appointment-details-dialog';
import { usePaymentDialogStore } from '@/stores/payment-dialog';

function AppointmentDetailsStepContainer() {
  const { t } = useTranslation();
  const { goNext } = useStepsDialog();
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;
  const paymentDialogStore = usePaymentDialogStore();
  const invoicesQuery = api.invoices.useGetInvoices(undefined, {
    enabled: false
  });

  if (!appointment) return null;

  const dialogTitle =
    appointment.title || t('appointmentDetails.defaultTitle' as never);

  const handleOpenInvoice = useCallback(async () => {
    if (!appointment.invoiceId) {
      return;
    }
    const cachedInvoice = invoicesQuery.data?.data.find(
      (item) => item.id === appointment.invoiceId
    );
    if (cachedInvoice) {
      appointmentDetails.close();
      paymentDialogStore.openFromAppointmentDetails(appointment, cachedInvoice);
      return;
    }
    const refreshed = await invoicesQuery.refetch();
    const fetchedInvoice = refreshed.data?.data.find(
      (item) => item.id === appointment.invoiceId
    );
    if (fetchedInvoice) {
      appointmentDetails.close();
      paymentDialogStore.openFromAppointmentDetails(appointment, fetchedInvoice);
    }
  }, [
    appointment.invoiceId,
    appointmentDetails,
    invoicesQuery,
    paymentDialogStore,
    appointment
  ]);

  return (
    <AppointmentDetailsStep
      appointment={appointment}
      title={dialogTitle}
      onOpenInvoice={handleOpenInvoice}
      onOpenAttachments={goNext}
      onNotesUpdated={(notes) => {
        appointmentDetails.open({ ...appointment, notes });
      }}
      showAttachmentsNav
      showBackButton={false}
    />
  );
}

function AttachmentsStep() {
  const { t } = useTranslation();
  const { goPrevious } = useStepsDialog();
  const appointment = useAppointmentDetailsDialogStore((s) => s.appointment);
  const patientId = appointment?.patientId;

  const attachmentsQuery = api.patientAttachments.useGetPatientAttachments(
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
          <Empty className="border-0 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ImageIcon className="size-5" weight="duotone" />
              </EmptyMedia>
              <EmptyTitle className="text-base">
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
                  <span className="text-white text-xs font-medium truncate px-2">
                    {attachment.filename}
                  </span>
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
          <AppointmentDetailsStepContainer />
          <AttachmentsStep />
        </StepsDialogBodyWithIndexProvider>
      </StepsDialogContent>
    </StepsDialog>
  );
}
