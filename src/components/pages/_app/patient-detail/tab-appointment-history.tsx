import { CalendarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { BigCalendar } from '@/components/common/big-calendar';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabAppointmentHistory } from '@/hooks/pages/_app/patient-detail/tab-appointment-history';

interface TabAppointmentHistoryProps {
  patientDetail: PatientDetailHook;
}

interface TabAppointmentHistoryComponentProps {
  props: TabAppointmentHistoryProps;
}

export function TabAppointmentHistory(
  props: TabAppointmentHistoryComponentProps
) {
  const { t } = useTranslation();
  const { patientDetail } = props.props;
  const tabAppointmentHistory = useTabAppointmentHistory();

  return (
    <div className="flex flex-col h-full overflow-hidden bg-background-base">
      <BigCalendar
        entriesLabel={t('patientDetail.appointmentHistory.entriesLabel')}
        entriesIcon={CalendarIcon}
        events={tabAppointmentHistory.events}
        users={tabAppointmentHistory.users}
        classNames={{
          viewContainer: 'flex-1 overflow-hidden'
        }}
        showFullScreenButton
        isFullScreen={patientDetail.isFullScreen}
        onFullScreenToggle={patientDetail.toggleFullScreen}
      />
    </div>
  );
}
