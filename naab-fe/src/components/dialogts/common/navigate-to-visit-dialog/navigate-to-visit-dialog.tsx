import { useEffect, useState } from 'react';
import { CalendarCheckIcon } from '@phosphor-icons/react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { useDialogsStore } from '@/stores/dialogs/store';
import { preparePatientVisitHighlight } from '@/utils/core/patient-visit-highlight';

export function NavigateToVisitDialog() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isOpen = useDialogsStore((state) => state.isOpen('navigateToVisit'));
  const event = useDialogsStore((state) => state.getData('navigateToVisit'));
  const closeFn = useDialogsStore((state) => state.close);
  const close = () => closeFn('navigateToVisit');
  const [lastEvent, setLastEvent] = useState(event);

  useEffect(() => {
    if (event) {
      setLastEvent(event);
    }
  }, [event]);

  const displayEvent = event ?? lastEvent;

  const hasVisit = Boolean(displayEvent?.visitId && displayEvent?.patientId);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      close();
    }
  };

  const handleConfirm = () => {
    if (!displayEvent?.patientId || !displayEvent?.visitId) {
      close();

      return;
    }

    close();
    preparePatientVisitHighlight(displayEvent.visitId);
    navigate({
      to: '/patients/$patientId',
      params: {
        patientId: displayEvent.patientId
      },
      search: { tab: 'teeth-diagram', visitId: displayEvent.visitId }
    });
  };

  if (!displayEvent) {
    return null;
  }

  const description = hasVisit
    ? t(
        'bigCalendar.navigateToVisit.description',
        'You will be redirected to this patient visit.'
      )
    : t(
        'bigCalendar.navigateToVisit.descriptionNoVisit',
        'This calendar event is not linked to a visit.'
      );

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('bigCalendar.navigateToVisit.title')}
      description={description}
      icon={CalendarCheckIcon}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('bigCalendar.navigateToVisit.confirm')}
      confirmVariant="primary"
      confirmDisabled={!hasVisit}
      onConfirm={handleConfirm}
    />
  );
}
