import { PatientQrDialog } from '@/components/dialogts/pages/_app/patient-qr-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderQrDialogProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderQrDialog(props: PatientHeaderQrDialogProps) {
  const patient = props.patientHeader.patient;

  if (!patient?.linkToken) {
    return null;
  }

  return (
    <PatientQrDialog
      open={props.patientHeader.isQrDialogOpen}
      onOpenChange={props.patientHeader.handleQrDialogOpenChange}
      linkToken={patient.linkToken}
      linkCode={patient.linkCode}
      onCopyLinkCode={props.patientHeader.handleCopyLinkCode}
    />
  );
}
