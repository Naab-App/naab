import { SendSmsDialog } from '@/components/common';
import { UploadAttachmentsDialog } from '@/components/pages/_app/patient-detail/tab-patient-information';
import { PatientDialog } from '@/components/pages/_app/patients/patients-table/patient-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail';

import { DeletePatientDialog } from '../delete-patient-dialog';
import { EditNotesDialog } from '../edit-notes-dialog';
import { PatientHeaderQrDialog } from './patient-header-qr-dialog';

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
      <DeletePatientDialog
        isOpen={props.patientHeader.isDeletePatientOpen}
        onClose={props.patientHeader.closeDeletePatientDialog}
        onConfirm={props.patientHeader.patientDetail.deletePatient}
        patientName={patient.name}
        isDeleting={props.patientHeader.patientDetail.isDeletingPatient}
      />
      <EditNotesDialog
        isOpen={props.patientHeader.patientDetail.isEditNotesOpen}
        onClose={props.patientHeader.patientDetail.closeEditNotesDialog}
        patientId={props.patientHeader.patientDetail.patientId}
        currentNotes={patient.notes ?? ''}
      />
      <PatientDialog patientDialog={props.patientHeader.editPatientDialog} />
      <SendSmsDialog />
      {props.patientHeader.canUploadAttachments && (
        <UploadAttachmentsDialog
          uploadAttachmentsDialog={props.patientHeader.uploadAttachmentsDialog}
        />
      )}
      {patient.linkToken && (
        <PatientHeaderQrDialog patientHeader={props.patientHeader} />
      )}
    </div>
  );
}
