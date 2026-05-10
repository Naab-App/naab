import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

const loadAllergyDialogModule = () =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog');

const loadDeleteAllergyDialogModule = () =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog');

const LazyAllergyDialog = lazy(() =>
  loadAllergyDialogModule().then((module) => ({
    default: module.AllergyDialog
  }))
);
const LazyDeleteAllergyDialog = lazy(() =>
  loadDeleteAllergyDialogModule().then((module) => ({
    default: module.DeleteAllergyDialog
  }))
);

export function AllergiesPage() {
  const allergiesPage = useAllergiesPage();
  const { allergies } = allergiesPage;

  return (
    <>
      <AllergiesTable {...allergiesPage} />
      <DeferredLazyRender
        isOpen={allergies.allergyDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadAllergyDialogModule}
        warmMountAfterIdle
      >
        <LazyAllergyDialog allergyDialog={allergies.allergyDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={allergies.deleteDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteAllergyDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteAllergyDialog deleteDialog={allergies.deleteDialog} />
      </DeferredLazyRender>
    </>
  );
}
