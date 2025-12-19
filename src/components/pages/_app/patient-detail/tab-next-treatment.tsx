import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

interface TabNextTreatmentProps {
  patientDetail: PatientDetailHook;
}

interface TabNextTreatmentComponentProps {
  props: TabNextTreatmentProps;
}

export function TabNextTreatment(_props: TabNextTreatmentComponentProps) {
  return (
    <div className="text-text-secondary">
      Next Treatment content will be displayed here.
    </div>
  );
}

