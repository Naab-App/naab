import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { PatientsTable } from '@/components/pages/_app/patients/patients-table/patients-table';
import { usePatientsPage } from '@/hooks/pages/_app/patients-page';

const loadPatientDialogModule = () =>
  import('@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog');

const LazyPatientDialog = lazy(() =>
  loadPatientDialogModule().then((module) => ({
    default: module.PatientDialog
  }))
);

export function PatientsPage() {
  const patientsPage = usePatientsPage();

  return (
    <>
      <PatientsTable {...patientsPage} />
      <DeferredLazyRender
        isOpen={patientsPage.patients.patientDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadPatientDialogModule}
        warmMountAfterIdle
      >
        <LazyPatientDialog
          patientDialog={patientsPage.patients.patientDialog}
        />
      </DeferredLazyRender>
    </>
  );
}
