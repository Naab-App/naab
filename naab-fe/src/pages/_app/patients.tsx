import { SendSmsDialog } from '@/components/dialogts/common/send-sms-dialog';
import { PatientDialog } from '@/components/dialogts/pages/_app/patients/patients-dialog-patient-dialog';
import { AddToFamilyDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/add-to-family-dialog';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/upload-attachments-dialog/upload-attachments-dialog';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

export function PatientsPage() {
  const patientsPage = usePatientsPage();
  const { patients } = patientsPage;

  return (
    <>
      <PatientsTable patientsPage={patientsPage} />
      <PatientDialog patientDialog={patients.patientDialog} />
      <SendSmsDialog />
      <UploadAttachmentsDialog
        uploadAttachmentsDialogUi={patients.uploadAttachmentsDialogUi}
      />
      {patients.addToFamilyDialog.patient ? (
        <AddToFamilyDialog
          isOpen={patients.addToFamilyDialog.isOpen}
          patientId={patients.addToFamilyDialog.patient.id}
          currentFamilyId={
            patients.addToFamilyDialog.patient.familyId ?? null
          }
          onClose={patients.addToFamilyDialog.closeDialog}
        />
      ) : null}
    </>
  );
}
