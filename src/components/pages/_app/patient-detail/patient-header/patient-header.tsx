import { PatientHeaderDialogs } from '@/components/dialogts/pages/_app/patient-detail/patient-header/patient-header-dialogs';
import { PatientHeaderActions } from '@/components/pages/_app/patient-detail/patient-header/patient-header-actions';
import { PatientHeaderProfile } from '@/components/pages/_app/patient-detail/patient-header/patient-header-profile';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientHeader } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderProps {
  patientDetail: PatientDetailHook;
}

export function PatientHeader(props: PatientHeaderProps) {
  const patientHeader = usePatientHeader({
    patientDetail: props.patientDetail
  });

  if (!patientHeader.patient) {
    return null;
  }

  return (
    <div className="flex min-w-0 overflow-hidden sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <PatientHeaderProfile patientHeader={patientHeader} />
      <PatientHeaderActions patientHeader={patientHeader} />
      <PatientHeaderDialogs patientHeader={patientHeader} />
    </div>
  );
}
