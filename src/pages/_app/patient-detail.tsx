import {
  PatientHeader,
  PatientTabs
} from '@/components/pages/_app/patient-detail';
import { usePatientDetail } from '@/hooks/pages/_app/patient-detail';

export function PatientDetailPage() {
  const patientDetail = usePatientDetail();

  const patientHeaderProps = { patientDetail };
  const patientTabsProps = { patientDetail };

  if (patientDetail.isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-text-secondary">Loading...</div>
      </div>
    );
  }

  if (patientDetail.isError || !patientDetail.patient) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-text-secondary">Patient not found.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full w-full">
      <PatientHeader props={patientHeaderProps} />
      <PatientTabs props={patientTabsProps} />
    </div>
  );
}
