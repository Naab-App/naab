import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog/send-sms-dialog';
import { DeletePatientDialog } from '@/components/dialogts/pages/_app/patient-detail/delete-patient-dialog';
import { EditNotesDialog } from '@/components/dialogts/pages/_app/patient-detail/edit-notes-dialog';
import { AddToFamilyDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/add-to-family-dialog';
import { PatientHeaderQrDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-header/patient-header-qr-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface PatientHeaderDialogsProps {
  patientHeader: PatientHeaderHook;
}

export function PatientHeaderDialogs(props: PatientHeaderDialogsProps) {
  const patient = props.patientHeader.patient;

  if (!patient) {
    return null;
  }

  return (
    <div className="absolute">
      <DeletePatientDialog patientHeader={props.patientHeader} />
      <EditNotesDialog patientHeader={props.patientHeader} />
      <SendSmsDialog />
      {patient.linkToken && (
        <PatientHeaderQrDialog patientHeader={props.patientHeader} />
      )}
      <AddToFamilyDialog
        isOpen={props.patientHeader.isAddToFamilyOpen}
        openNonce={props.patientHeader.addToFamilyOpenNonce}
        patientId={props.patientHeader.patientDetail.patientId}
        currentFamilyId={patient.familyId ?? null}
        onClose={props.patientHeader.closeAddToFamilyDialog}
      />
    </div>
  );
}
