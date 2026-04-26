import { Suspense, lazy } from 'react';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

const LazyPatientDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog').then(
    (module) => ({
      default: module.PatientDialog
    })
  )
);

export function PatientsPage() {
  const patientsPage = usePatientsPage();

  return (
    <>
      <PatientsTable {...patientsPage} />
      <Suspense fallback={null}>
        <LazyPatientDialog
          patientDialog={patientsPage.patients.patientDialog}
        />
      </Suspense>
    </>
  );
}
