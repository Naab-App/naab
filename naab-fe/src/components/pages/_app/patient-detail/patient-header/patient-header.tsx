import { PatientHeaderActions } from '@/components/pages/_app/patient-detail/patient-header/patient-header-actions';
import { PatientHeaderProfile } from '@/components/pages/_app/patient-detail/patient-header/patient-header-profile';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeader(props: PatientHeaderProps) {
  if (!props.patientHeader.patient) {
    return null;
  }

  return (
    <div className="flex min-w-0 justify-between gap-4 border-b border-border-default px-4 py-4 sm:items-center md:px-6 md:py-6">
      <PatientHeaderProfile patientHeader={props.patientHeader} />
      <PatientHeaderActions patientHeader={props.patientHeader} />
    </div>
  );
}
