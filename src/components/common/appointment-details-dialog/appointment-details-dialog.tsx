import { useCallback, useEffect, useState } from 'react';

import {
  CalendarIcon,
  CaretRightIcon,
  ClockIcon,
  ImageIcon,
  NoteIcon,
  PencilSimpleIcon,
  PrinterIcon,
  ReceiptIcon,
  UserIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { appointments, appointmentsKeys } from '@/api/appointments';
import { api } from '@/api';
import { PaymentSuccessIcon } from '@/assets/common/payment-success-icon';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import {
  StepsDialog,
  StepsDialogBodyWithIndexProvider,
  StepsDialogContent,
  StepsDialogStep,
  useStepsDialog
} from '@/components/common/steps-dialog';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { Textarea } from '@/components/ui/textarea';
import { useAppointmentDetailsDialog } from '@/hooks/common/appointment-details-dialog';
import { useAppointmentDetailsDialogStore } from '@/stores/appointment-details-dialog';
import { cn } from '@/utils/common';
import { formatDurationHumanReadable } from '@/utils/common/date-format';

function formatCurrency(amount: number): string {
  return '₪' + amount.toFixed(2);
}

function formatDate(date: Date, locale: string): string {
  return date.toLocaleDateString(locale === 'ar' ? 'ar-SA' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function NotesPopover({
  initialNotes,
  appointmentId
}: {
  initialNotes: string;
  appointmentId: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const store = useAppointmentDetailsDialogStore();
  const [notes, setNotes] = useState(initialNotes);
  const [open, setOpen] = useState(false);
  const updateAppointment = appointments.useUpdateAppointment();

  useEffect(() => {
    if (open) {
      setNotes(initialNotes);
    }
  }, [open, initialNotes]);

  const handleSave = () => {
    if (store.appointment) {
      store.open({ ...store.appointment, notes });
    }

    updateAppointment.mutate(
      {
        appointmentId,
        body: { notes }
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: appointmentsKeys.all });
          setOpen(false);
        },
        onError: () => {
          if (store.appointment) {
            store.open({ ...store.appointment, notes: initialNotes });
          }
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
        <div className="flex flex-col gap-4">
          <div className="space-y-2">
            <p className="text-sm font-medium text-text-primary">
              {t('appointmentDetails.editNotes' as never)}
            </p>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[100px] resize-none"
              placeholder={t('patientDetail.editNotesDialog.notesPlaceholder' as never)}
              autoFocus
            />
          </div>
          <Button
            onClick={handleSave}
            disabled={updateAppointment.isPending}
            className="w-full"
          >
            {t('common.save' as never)}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function AttachmentsNavButton() {
  const { t } = useTranslation();
  const { goNext } = useStepsDialog();

  return (
    <div className="border-b border-border-subtle">
      <button
        type="button"
        className="w-full px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-background-surface/50 transition-colors"
        onClick={goNext}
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
  onOpenInvoice: () => void;
}

function AppointmentDetailsStep(props: AppointmentDetailsStepProps) {
  const { t } = useTranslation();
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;

  if (!appointment) return null;

  const dialogTitle = appointment.title || t('appointmentDetails.defaultTitle' as never);
  const hasInvoice = !!appointment.invoiceId;

  return (
    <StepsDialogStep
      title={dialogTitle}
      icon={CalendarIcon}
      iconWeight="duotone"
      hideFooter
      showBackButton={false}
      footer={
        <div className="px-6 py-4 border-t border-border-subtle flex gap-3">
          <Button
            variant="outline"
            className="flex-1 text-error border-error hover:bg-error/10 hover:text-error"
            onClick={appointmentDetails.handleCancel}
          >
            {t('appointmentDetails.cancel' as never)}
          </Button>
          <Button
            variant="outline"
            className="flex-1 text-primary border-primary hover:bg-primary/10"
            onClick={appointmentDetails.handleReschedule}
          >
            {t('appointmentDetails.reschedule' as never)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col">
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="flex items-center gap-4">
            <div className="size-14 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-lg">
              {appointmentDetails.getPatientInitials(appointment.patientName)}
            </div>
            <div className="flex-1">
              <p className="text-xs text-text-secondary mb-0.5">
                {t('appointmentDetails.patientName' as never)}
              </p>
              <p className="text-lg font-semibold text-text-primary">
                {appointment.patientName}
              </p>
            </div>
          </div>
        </div>
        <div className="px-6 py-3 border-b border-border-subtle bg-background-surface/30">
          <div className="flex items-center gap-2">
            <NoteIcon className="size-4 text-text-secondary" />
            <p className="flex-1 text-sm text-text-secondary italic">
              &ldquo;
              {appointment.notes || t('appointmentDetails.noNotes' as never)}
              &rdquo;
            </p>
            <NotesPopover
              initialNotes={appointment.notes || ''}
              appointmentId={String(appointment.id)}
            />
          </div>
        </div>
        <div className="px-6 py-4 border-b border-border-subtle">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <UserIcon className="size-5 text-text-secondary" weight="duotone" />
              </div>
              <div>
                <p className="text-[10px] text-text-tertiary uppercase tracking-wide">
                  {t('appointmentDetails.dentist' as never)}
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {appointment.user.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-background-surface flex items-center justify-center">
                <ClockIcon className="size-5 text-text-secondary" weight="duotone" />
              </div>
              <div>
                <p className="text-[10px] text-text-tertiary uppercase tracking-wide">
                  {t('appointmentDetails.dateAndTime' as never)}
                </p>
                <p className="text-sm font-medium text-text-primary">
                  {appointmentDetails.formatAppointmentDate(appointment)}
                </p>
                <p className="text-xs text-text-secondary">
                  {appointmentDetails.formatAppointmentTime(appointment)}
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="px-6 py-3 border-b border-border-subtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ReceiptIcon className="size-4 text-text-secondary" />
            <span className="text-sm text-text-primary">
              {t('appointmentDetails.invoice' as never)}
            </span>
            {hasInvoice && appointment.invoiceStatus && (
              <span
                className={cn(
                  'text-[10px] font-semibold px-2 py-0.5 rounded uppercase',
                  appointmentDetails.invoiceStatusColors[appointment.invoiceStatus]
                )}
              >
                {appointmentDetails.invoiceStatusLabels[appointment.invoiceStatus]}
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
        </div>
        <AttachmentsNavButton />
      </div>
    </StepsDialogStep>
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

interface InvoicePaymentStepProps {
  invoiceId: string;
  onPayWithCash: () => void;
}

function InvoicePaymentStep(props: InvoicePaymentStepProps) {
  const { t, i18n } = useTranslation();
  const { goPrevious } = useStepsDialog();
  const invoiceQuery = api.invoices.useGetInvoice(props.invoiceId);
  const invoice = invoiceQuery.data;

  if (invoiceQuery.isLoading || !invoice) {
    return (
      <StepsDialogStep
        title={t('sales.paymentDialog.loading' as never)}
        icon={ReceiptIcon}
        hideFooter
        showBackButton
        onBack={goPrevious}
      >
        <div className="flex items-center justify-center py-12">
          <LoadingSpinner size="sm" removePadding />
        </div>
      </StepsDialogStep>
    );
  }

  const patientName = invoice.patient
    ? `${invoice.patient.firstName} ${invoice.patient.lastName}`
    : '-';
  const subtotal = invoice.balance;
  const tax = 0;
  const total = subtotal + tax;

  return (
    <StepsDialogStep
      title={`${t('sales.paymentDialog.invoiceNumber' as never)} ${invoice.invoiceNumber}`}
      icon={ReceiptIcon}
      nextLabel={t('sales.paymentDialog.payWithCash' as never)}
      onNext={props.onPayWithCash}
      showBackButton
      onBack={goPrevious}
    >
      <div className="px-6 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
        <div className="flex items-start justify-between pb-3 border-b border-border-subtle">
          <div>
            <p className="text-xs text-text-secondary mb-0.5">
              {t('sales.paymentDialog.billTo' as never)}
            </p>
            <p className="text-text-primary text-sm font-medium">{patientName}</p>
          </div>
          <div className="text-end">
            <p className="text-xs text-text-secondary mb-0.5">
              {t('sales.paymentDialog.billDate' as never)}
            </p>
            <p className="text-text-primary text-sm font-medium">
              {new Date().toLocaleDateString('en-US', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
              })}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 pt-3 border-t border-border-subtle">
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.successStep.hoursSpent' as never)}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatDurationHumanReadable(150, i18n.language as 'ar' | 'en')}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.subtotal' as never)}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(subtotal)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.tax' as never)}
            </span>
            <span className="text-sm font-medium text-text-primary">
              {formatCurrency(tax)}
            </span>
          </div>
          <div className="border-t border-t-border-dark/60 border-dashed my-0.5" />
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-text-primary">
              {t('sales.paymentDialog.total' as never)}
            </span>
            <span className="text-sm font-bold text-text-primary">
              {formatCurrency(total)}
            </span>
          </div>
        </div>
      </div>
    </StepsDialogStep>
  );
}

interface CashPaymentStepProps {
  invoiceId: string;
  onPaymentComplete: (result: PaymentResult) => void;
}

interface PaymentResult {
  amountPaid: number;
  amountReceived: number;
  changeMoney: number;
  paidAt: Date;
}

function CashPaymentStep(props: CashPaymentStepProps) {
  const { t } = useTranslation();
  const { goPrevious, goNext } = useStepsDialog();
  const invoiceQuery = api.invoices.useGetInvoice(props.invoiceId);
  const addPaymentMutation = api.invoices.useAddInvoicePayment();
  const [cashAmount, setCashAmount] = useState('');
  const invoice = invoiceQuery.data;

  const total = invoice ? invoice.balance : 0;

  useEffect(() => {
    if (invoice) {
      setCashAmount(invoice.balance.toFixed(2));
    }
  }, [invoice]);

  const handlePay = async () => {
    if (!invoice) return;

    const parsed = parseFloat(cashAmount);
    const amountReceived = cashAmount === '' || isNaN(parsed) ? total : parsed;
    const amountPaid = amountReceived > 0 ? amountReceived : total;
    const changeMoney = Math.max(0, amountReceived - total);

    try {
      await addPaymentMutation.mutateAsync({
        invoiceId: props.invoiceId,
        body: {
          amount: amountPaid,
          paymentMethod: 'cash',
          receivedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to add payment:', error);
    }

    props.onPaymentComplete({
      amountPaid,
      amountReceived,
      changeMoney,
      paidAt: new Date()
    });
    goNext();
  };

  const quickAmounts = [50, 100, 200];

  return (
    <StepsDialogStep
      title={t('sales.paymentDialog.cashPayment' as never)}
      icon={ReceiptIcon}
      nextLabel={t('sales.paymentDialog.confirmPayment' as never)}
      onNext={handlePay}
      nextDisabled={addPaymentMutation.isPending}
      isLoading={addPaymentMutation.isPending}
      showBackButton
      onBack={goPrevious}
    >
      <div className="px-6 py-4 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-text-primary">
            {t('sales.paymentDialog.amountReceived' as never)}
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={cashAmount}
            onChange={(e) => setCashAmount(e.target.value)}
            className="w-full px-3 py-2 text-lg font-semibold border border-border-default rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="0.00"
          />
        </div>
        <div className="flex gap-2">
          {quickAmounts.map((amount) => (
            <Button
              key={amount}
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setCashAmount(amount.toFixed(2))}
            >
              ₪{amount}
            </Button>
          ))}
        </div>
        <div className="flex justify-between items-center pt-3 border-t border-border-subtle">
          <span className="text-sm text-text-secondary">
            {t('sales.paymentDialog.total' as never)}
          </span>
          <span className="text-lg font-bold text-text-primary">
            {formatCurrency(total)}
          </span>
        </div>
        {parseFloat(cashAmount) > total && (
          <div className="flex justify-between items-center">
            <span className="text-sm text-text-secondary">
              {t('sales.paymentDialog.change' as never)}
            </span>
            <span className="text-lg font-bold text-success">
              {formatCurrency(parseFloat(cashAmount) - total)}
            </span>
          </div>
        )}
      </div>
    </StepsDialogStep>
  );
}

interface PaymentSuccessStepProps {
  invoiceId: string;
  paymentResult: PaymentResult | null;
}

function PaymentSuccessStepContent(props: PaymentSuccessStepProps) {
  const { t, i18n } = useTranslation();
  const [isPrinting, setIsPrinting] = useState(false);
  const invoiceQuery = api.invoices.useGetInvoice(props.invoiceId);
  const invoice = invoiceQuery.data;

  const subtotal = invoice?.totalAmount ?? 0;
  const tax = 0;
  const total = subtotal + tax;

  const paymentResult = props.paymentResult ?? {
    amountPaid: invoice?.paidAmount ?? 0,
    amountReceived: invoice?.paidAmount ?? 0,
    changeMoney: 0,
    paidAt: invoice ? new Date(invoice.updatedAt) : new Date()
  };

  const handlePrintReceipt = useCallback(async () => {
    if (!invoice) return;
    setIsPrinting(true);
    try {
      const { downloadInvoice } = await import('@/utils/pages/sales');
      await downloadInvoice(invoice);
    } catch (error) {
      console.error('Failed to generate invoice PDF:', error);
    } finally {
      setIsPrinting(false);
    }
  }, [invoice]);

  return (
    <StepsDialogStep
      title={t('sales.paymentDialog.paymentComplete' as never)}
      icon={ReceiptIcon}
      hideFooter
      preventBack
      footer={
        <div className="flex items-center gap-3 px-6 py-5 border-t border-border-subtle">
          <Button
            type="button"
            variant="outline"
            className="flex-1 text-base"
            size="xl"
            onClick={handlePrintReceipt}
            disabled={isPrinting}
          >
            {isPrinting ? (
              <LoadingSpinner size="xxs" removePadding />
            ) : (
              <PrinterIcon className="size-5" weight="duotone" />
            )}
            {t('sales.paymentDialog.successStep.printReceipt' as never)}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6 px-6 py-5">
        <div className="flex flex-col items-center text-center gap-3.5">
          <div className="flex flex-col gap-y-3.5 items-center">
            <PaymentSuccessIcon size={70} />
            <h2 className="text-xl font-semibold text-text-primary">
              {t('sales.paymentDialog.successStep.title' as never)}
            </h2>
          </div>
          <div className="flex flex-col items-center gap-1">
            <p className="text-2xl font-bold text-text-primary">
              {formatCurrency(paymentResult.amountReceived)}
            </p>
            <p className="text-sm text-text-secondary">
              {t('sales.paymentDialog.successStep.datePrefix' as never)}{' '}
              {formatDate(paymentResult.paidAt, i18n.language)}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 border rounded-xl px-4 py-3">
          <p className="text-sm font-medium text-text-primary">
            {t('sales.paymentDialog.successStep.paymentDetails' as never)}
          </p>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.hoursSpent' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatDurationHumanReadable(150, i18n.language as 'ar' | 'en')}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.subtotal' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.tax' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(tax)}
              </span>
            </div>
            <div className="border-t border-t-border-dark/60 border-dashed my-1" />
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-text-primary">
                {t('sales.paymentDialog.total' as never)}
              </span>
              <span className="text-sm font-bold text-text-primary">
                {formatCurrency(total)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.totalPaid' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(paymentResult.amountReceived)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-text-secondary">
                {t('sales.paymentDialog.successStep.remaining' as never)}
              </span>
              <span className="text-sm font-medium text-text-primary">
                {formatCurrency(paymentResult.changeMoney)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </StepsDialogStep>
  );
}

function AppointmentDialogContent() {
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;
  const [paymentResult, setPaymentResult] = useState<PaymentResult | null>(null);
  const { setActiveStep } = useStepsDialog();

  if (!appointment) return null;

  const invoiceId = appointment.invoiceId;
  const isPaid = appointment.invoiceStatus === 'paid';

  const handleOpenInvoice = () => {
    if (invoiceId) {
      setActiveStep(isPaid ? 4 : 2);
    }
  };

  const handlePaymentComplete = (result: PaymentResult) => {
    setPaymentResult(result);
  };

  return (
    <>
      <AppointmentDetailsStep onOpenInvoice={handleOpenInvoice} />
      <AttachmentsStep />
      {invoiceId && (
        <>
          <InvoicePaymentStep invoiceId={invoiceId} onPayWithCash={() => {}} />
          <CashPaymentStep
            invoiceId={invoiceId}
            onPaymentComplete={handlePaymentComplete}
          />
          <PaymentSuccessStepContent
            invoiceId={invoiceId}
            paymentResult={paymentResult}
          />
        </>
      )}
    </>
  );
}

export function AppointmentDetailsDialog() {
  const appointmentDetails = useAppointmentDetailsDialog();
  const appointment = appointmentDetails.appointment;

  if (!appointment) return null;

  const isPaid = appointment.invoiceStatus === 'paid';
  const hasInvoice = !!appointment.invoiceId;
  const defaultStep = 0;

  return (
    <StepsDialog
      key={`appointment-${appointment.id}`}
      defaultStep={defaultStep}
      open={appointmentDetails.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          appointmentDetails.close();
        }
      }}
    >
      <StepsDialogContent className="sm:max-w-[500px]" showCloseButton>
        <StepsDialogBodyWithIndexProvider>
          <AppointmentDialogContent />
        </StepsDialogBodyWithIndexProvider>
      </StepsDialogContent>
    </StepsDialog>
  );
}
