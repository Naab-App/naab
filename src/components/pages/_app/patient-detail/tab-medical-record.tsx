import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';

interface TabMedicalRecordProps {
  patientDetail: PatientDetailHook;
}

interface TabMedicalRecordComponentProps {
  props: TabMedicalRecordProps;
}

export function TabMedicalRecord(_props: TabMedicalRecordComponentProps) {
  return (
    <div className="text-text-secondary">
      Medical Record content will be displayed here.
    </div>
  );
}

