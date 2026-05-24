import { BigCalendar } from '@/components/common/big-calendar/big-calendar';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import type { TabVisitHistoryHook } from '@/hooks/pages/_app/patient-detail/tab-visit-history';

interface TabVisitHistoryProps {
  patientDetail: PatientDetailHook;
  tabVisitHistory: TabVisitHistoryHook;
}

export function TabVisitHistory(props: TabVisitHistoryProps) {
  return (
    <div className="flex flex-col h-full bg-background-base -mx-4">
      <BigCalendar
        {...props.tabVisitHistory.bigCalendarProps}
        isFullScreen={props.patientDetail.isFullScreen}
        onFullScreenToggle={props.patientDetail.toggleFullScreen}
      />
    </div>
  );
}
