import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

interface TabAppointmentHistoryProps {
  patientDetail: PatientDetailHook;
}

interface TabAppointmentHistoryComponentProps {
  props: TabAppointmentHistoryProps;
}

export function TabAppointmentHistory(_props: TabAppointmentHistoryComponentProps) {
  return (
    <div className="text-text-secondary">
      Appointment History content will be displayed here.
    </div>
  );
}

