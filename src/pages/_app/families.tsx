import { Suspense, lazy } from 'react';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { useFamiliesPage } from '@/hooks/pages/_app/families-page';

const LazyFamilyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-dialog').then(
    (module) => ({
      default: module.FamilyDialog
    })
  )
);
const LazyDeleteFamilyDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog').then(
    (module) => ({
      default: module.DeleteFamilyDialog
    })
  )
);
const LazyFamilyDetailsDialog = lazy(() =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog').then(
    (module) => ({
      default: module.FamilyDetailsDialog
    })
  )
);

export function FamiliesPage() {
  const familiesPage = useFamiliesPage();
  const { families } = familiesPage;

  return (
    <>
      <FamiliesTable {...familiesPage} />
      <Suspense fallback={null}>
        <LazyFamilyDialog familyDialog={families.familyDialog} />
        <LazyDeleteFamilyDialog deleteDialog={families.deleteDialog} />
        <LazyFamilyDetailsDialog
          isOpen={families.detailsDialog.isOpen}
          familyId={families.detailsDialog.selectedFamilyId}
          onClose={families.detailsDialog.close}
        />
      </Suspense>
    </>
  );
}
