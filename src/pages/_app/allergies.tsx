import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { AllergiesTable } from '@/components/pages/_app/allergies/allergies-table';
import { useAllergiesPage } from '@/hooks/pages/_app/allergies-page';

const LazyAllergyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog').then(
    (module) => ({
      default: module.AllergyDialog
    })
  )
);
const LazyDeleteAllergyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog').then(
    (module) => ({
      default: module.DeleteAllergyDialog
    })
  )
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
      >
        <LazyAllergyDialog allergyDialog={allergies.allergyDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={allergies.deleteDialog.isOpen}
        keepMountedAfterOpen
      >
        <LazyDeleteAllergyDialog deleteDialog={allergies.deleteDialog} />
      </DeferredLazyRender>
    </>
  );
}
