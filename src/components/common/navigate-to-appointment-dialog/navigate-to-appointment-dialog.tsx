import { CalendarCheckIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common/dialog-wrapper';
import { useDialogsStore } from '@/stores/dialogs';

export function NavigateToAppointmentDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isOpen = useDialogsStore((state) => state.isOpen('navigateToAppointment'));
  const event = useDialogsStore((state) => state.getData('navigateToAppointment'));
  const closeFn = useDialogsStore((state) => state.close);
  const close = () => closeFn('navigateToAppointment');

  const hasTreatmentPlan = Boolean(event?.treatmentPlanId && event?.patientId);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      close();
    }
  };

  const handleConfirm = () => {
    if (!event?.patientId || !event?.treatmentPlanId) {
      close();
      return;
    }

    close();
    navigate({
      to: '/treatment-plan/$patientId/$treatmentPlanId',
      params: {
        patientId: event.patientId,
        treatmentPlanId: event.treatmentPlanId
      },
      search: { addVisit: false, visitDateTime: undefined, visitDuration: undefined },
      hash: 'visits'
    });
  };

  if (!event) {
    return null;
  }

  const description = hasTreatmentPlan
    ? t('bigCalendar.navigateToAppointment.description')
    : t('bigCalendar.navigateToAppointment.descriptionNoTreatmentPlan');

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('bigCalendar.navigateToAppointment.title')}
      description={description}
      icon={CalendarCheckIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('bigCalendar.navigateToAppointment.confirm')}
      confirmVariant="primary"
      confirmDisabled={!hasTreatmentPlan}
      onConfirm={handleConfirm}
    />
  );
}
