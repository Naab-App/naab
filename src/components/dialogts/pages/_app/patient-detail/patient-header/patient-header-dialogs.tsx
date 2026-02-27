import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog/send-sms-dialog';
import { AddToFamilyDialog } from '@/components/dialogts/pages/_app/families/add-to-family-dialog';
import { DeletePatientDialog } from '@/components/dialogts/pages/_app/patient-detail/delete-patient-dialog';
import { EditNotesDialog } from '@/components/dialogts/pages/_app/patient-detail/edit-notes-dialog';
import { PatientHeaderQrDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-header/patient-header-qr-dialog';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-attachments-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-table/patient-dialog';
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
      <PatientDialog patientDialog={props.patientHeader.editPatientDialog} />
      <SendSmsDialog />
      {props.patientHeader.canUploadAttachments && (
        <UploadAttachmentsDialog
          uploadAttachmentsDialogUi={
            props.patientHeader.uploadAttachmentsDialogUi
          }
        />
      )}
      {patient.linkToken && (
        <PatientHeaderQrDialog patientHeader={props.patientHeader} />
      )}
      <AddToFamilyDialog
        isOpen={props.patientHeader.isAddToFamilyOpen}
        patientId={props.patientHeader.patientDetail.patientId}
        currentFamilyId={patient.familyId ?? null}
        onClose={props.patientHeader.closeAddToFamilyDialog}
      />
    </div>
  );
}
