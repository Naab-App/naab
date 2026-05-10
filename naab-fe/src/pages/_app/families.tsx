import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { FamiliesTable } from '@/components/pages/_app/families/families-table';
import { useFamiliesPage } from '@/hooks/pages/_app/families-page';

const loadFamilyDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-dialog');

const loadDeleteFamilyDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog');

const loadFamilyDetailsDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog');

const LazyFamilyDialog = lazy(() =>
  loadFamilyDialogModule().then((module) => ({
    default: module.FamilyDialog
  }))
);
const LazyDeleteFamilyDialog = lazy(() =>
  loadDeleteFamilyDialogModule().then((module) => ({
    default: module.DeleteFamilyDialog
  }))
);
const LazyFamilyDetailsDialog = lazy(() =>
  loadFamilyDetailsDialogModule().then((module) => ({
    default: module.FamilyDetailsDialog
  }))
);

export function FamiliesPage() {
  const familiesPage = useFamiliesPage();
  const { families } = familiesPage;

  return (
    <>
      <FamiliesTable {...familiesPage} />
      <DeferredLazyRender
        isOpen={families.familyDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadFamilyDialogModule}
        warmMountAfterIdle
      >
        <LazyFamilyDialog familyDialog={families.familyDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={families.deleteDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadDeleteFamilyDialogModule}
        warmMountAfterIdle
      >
        <LazyDeleteFamilyDialog deleteDialog={families.deleteDialog} />
      </DeferredLazyRender>
      <DeferredLazyRender
        isOpen={families.detailsDialog.isOpen}
        keepMountedAfterOpen
        preloadAfterIdle
        preloadModule={loadFamilyDetailsDialogModule}
        warmMountAfterIdle
      >
        <LazyFamilyDetailsDialog
          isOpen={families.detailsDialog.isOpen}
          familyId={families.detailsDialog.selectedFamilyId}
          onClose={families.detailsDialog.close}
        />
      </DeferredLazyRender>
    </>
  );
}
