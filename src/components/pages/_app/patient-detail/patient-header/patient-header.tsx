import {
  type PatientDetailHook,
  usePatientHeader
} from '@/hooks/pages/_app/patient-detail';

import { PatientHeaderActions } from './patient-header-actions';
import { PatientHeaderDialogs } from './patient-header-dialogs';
import { PatientHeaderProfile } from './patient-header-profile';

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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 md:px-6 py-4 md:py-6 border-b border-border-default">
      <PatientHeaderProfile patientHeader={patientHeader} />
      <PatientHeaderActions patientHeader={patientHeader} />
      <PatientHeaderDialogs patientHeader={patientHeader} />
    </div>
  );
}
