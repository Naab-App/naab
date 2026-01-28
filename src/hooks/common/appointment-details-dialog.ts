import { format, parseISO } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import {
  type AppointmentDetails,
  type AppointmentStatus,
  type InvoiceStatus,
  type PaymentStatus,
  useDialogsStore
} from '@/stores/dialogs';

export type AppointmentDetailsDialogHook = ReturnType<
  typeof useAppointmentDetailsDialog
>;

export function useAppointmentDetailsDialog() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'ar' ? ar : enUS;
  const isOpen = useDialogsStore((state) => state.isOpen('appointmentDetails'));
  const appointment = useDialogsStore((state) => state.getData('appointmentDetails'));
  const openFn = useDialogsStore((state) => state.open);
  const closeFn = useDialogsStore((state) => state.close);
  const open = (data: AppointmentDetails) => openFn('appointmentDetails', data);
  const close = () => closeFn('appointmentDetails');

  const statusLabels: Record<AppointmentStatus, string> = {
    registered: t('appointmentDetails.status.registered' as never),
    confirmed: t('appointmentDetails.status.confirmed' as never),
    cancelled: t('appointmentDetails.status.cancelled' as never),
    completed: t('appointmentDetails.status.completed' as never)
  };

  const statusColors: Record<AppointmentStatus, string> = {
    registered: 'bg-blue-100 text-blue-700 border-blue-200',
    confirmed: 'bg-green-100 text-green-700 border-green-200',
    cancelled: 'bg-red-100 text-red-700 border-red-200',
    completed: 'bg-gray-100 text-gray-700 border-gray-200'
  };

  const paymentStatusLabels: Record<PaymentStatus, string> = {
    unpaid: t('appointmentDetails.paymentStatus.unpaid' as never),
    partially_paid: t(
      'appointmentDetails.paymentStatus.partiallyPaid' as never
    ),
    paid: t('appointmentDetails.paymentStatus.paid' as never)
  };

  const paymentStatusColors: Record<PaymentStatus, string> = {
    unpaid: 'bg-red-100 text-red-600',
    partially_paid: 'bg-orange-100 text-orange-600',
    paid: 'bg-green-100 text-green-600'
  };

  const invoiceStatusLabels: Record<InvoiceStatus, string> = {
    draft: t('appointmentDetails.invoiceStatus.draft' as never),
    pending: t('appointmentDetails.invoiceStatus.pending' as never),
    partial: t('appointmentDetails.invoiceStatus.partial' as never),
    paid: t('appointmentDetails.invoiceStatus.paid' as never),
    overdue: t('appointmentDetails.invoiceStatus.overdue' as never),
    cancelled: t('appointmentDetails.invoiceStatus.cancelled' as never)
  };

  const invoiceStatusColors: Record<InvoiceStatus, string> = {
    draft: 'bg-gray-100 text-gray-600',
    pending: 'bg-yellow-100 text-yellow-700',
    partial: 'bg-orange-100 text-orange-600',
    paid: 'bg-green-100 text-green-600',
    overdue: 'bg-red-100 text-red-600',
    cancelled: 'bg-gray-100 text-gray-500'
  };

  const formatAppointmentDate = (appointment: AppointmentDetails | null) => {
    if (!appointment) return '';
    const start = parseISO(appointment.startDate);
    return format(start, 'EEE, d MMM', { locale });
  };

  const formatAppointmentTime = (appointment: AppointmentDetails | null) => {
    if (!appointment) return '';
    const start = parseISO(appointment.startDate);
    const end = parseISO(appointment.endDate);
    return `${format(start, 'h:mm', { locale })}-${format(end, 'h:mm a', { locale })}`;
  };

  const getPatientInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleChangeStatus = (_status: AppointmentStatus) => {};

  const handleEditNotes = () => {};

  const handleOpenInvoice = (_invoiceId: string) => {};

  const handleCancel = () => {
    close();
  };

  const handleReschedule = () => {
    close();
  };

  return {
    isOpen,
    appointment,
    open,
    close,
    statusLabels,
    statusColors,
    paymentStatusLabels,
    paymentStatusColors,
    invoiceStatusLabels,
    invoiceStatusColors,
    formatAppointmentDate,
    formatAppointmentTime,
    getPatientInitials,
    handleChangeStatus,
    handleEditNotes,
    handleOpenInvoice,
    handleCancel,
    handleReschedule
  };
}
