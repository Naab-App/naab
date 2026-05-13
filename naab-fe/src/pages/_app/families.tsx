import { lazy } from 'react';
import { DeferredLazyRender } from '@/components/common/deferred-lazy-render';
import { FamiliesTable } from '@/components/pages/_app/families-table';
import { useFamiliesPage } from '@/hooks/pages/_app/families-page';

const loadFamilyDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/family-dialog');

const loadDeleteFamilyDialogModule = () =>
  import('@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog');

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
    </>
  );
}
