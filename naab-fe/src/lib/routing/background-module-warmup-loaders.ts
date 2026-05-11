import { handleRecoverableAssetLoadError } from '@/utils/core/asset-reload-recovery';

export type BackgroundModuleWarmupLoader = () => Promise<unknown>;
export type WaitForWarmupSlot = (timeoutMs?: number) => Promise<void>;

interface WarmBackgroundModulesOptions {
  globalInteractiveBackgroundModuleWarmupLoaders: readonly BackgroundModuleWarmupLoader[];
  waitForWarmupSlot: WaitForWarmupSlot;
}

interface WarmRouteInteractiveModulesOptions {
  isConnectionWarmupAllowed: () => boolean;
  waitForWarmupSlot: WaitForWarmupSlot;
}

export const lightBackgroundModuleWarmupLoaders = [
  () => import('@/integrations/i18n/locales/en.json'),
  () => import('@/integrations/i18n/locales/ar.json')
] as const satisfies readonly BackgroundModuleWarmupLoader[];

export const routeInteractiveBackgroundModuleWarmupLoaders = [
  () =>
    import('@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog'),
  () => import('@/components/dialogts/common/restock-dialog/restock-dialog'),
  () => import('@/components/dialogts/common/export-dialog/export-dialog'),
  () =>
    import('@/components/dialogts/common/delete-invoice-dialog/delete-invoice-dialog'),
  () =>
    import('@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog'),
  () => import('@/components/dialogts/common/dialog-wrapper/dialog-wrapper'),
  () =>
    import('@/components/dialogts/pages/_app/allergies/allergies-dialog/allergy-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/allergies/allergies-dialog/delete-allergy-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/branches/branches-dialog/add-branch-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/clinic/clinic-dialog/expense-detail-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/family-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/delete-family-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/families/families-dialog/family-details-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/medicines/medicines-dialog/medicine-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/medicines/medicines-dialog/delete-medicine-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/patient-detail/patient-detail-dialog/patient-detail-dialogs'),
  () =>
    import('@/components/dialogts/pages/_app/patients/patients-dialog/patient-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/sales/sales-dialog/payment-details-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/tab-profile/edit-name-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/delete-account-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/password-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/tab-clinic/edit-clinic-name-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/settings/settings-dialog/transfer-ownership-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-table/edit-staff-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/edit-dentist-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/delete-staff-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/staff/staff-dialog/invite-member-dialog'),
  () =>
    import('@/components/dialogts/pages/_app/treatments/treatments-dialog/treatment-dialog'),
  () =>
    import('@/components/dialogts/pages/session-replay/session-replay-dialog/session-replay-add-bookmark-dialog')
] as const satisfies readonly BackgroundModuleWarmupLoader[];

export const heavyBackgroundModuleWarmupLoaders = [
  () => import('@/components/ui/sparkles'),
  () => import('@react-pdf/renderer'),
  () => import('@/components/pages/_app/patient-detail/prescription-pdf'),
  () => import('@/components/pages/_app/sales/invoice-pdf'),
  () => import('@/components/pages/_app/sales/payment-pdf')
] as const satisfies readonly BackgroundModuleWarmupLoader[];

export function createGlobalInteractiveBackgroundModuleWarmupLoaders(
  warmNotificationPopoverData: BackgroundModuleWarmupLoader
) {
  return [
    warmNotificationPopoverData,
    () => import('@/components/core/deferred-layout-managers'),
    () =>
      import('@/components/dialogts/common/sign-out-confirmation-dialog/sign-out-confirmation-dialog'),
    () => import('@/components/dialogts/core/payment-dialog/payment-dialog'),
    () =>
      import('@/components/common/data-table/data-table-action-bar/mobile-search-drawer'),
    () =>
      import('@/components/common/data-table/advanced-filters/advanced-filter-builder'),
    () =>
      import('@/components/common/data-table/column-settings-popover/column-settings-content'),
    () => import('@/components/pages/_app/side-bar/mobile-sidebar-drawer'),
    () => import('@/components/dialogts/common/pricing-dialog/pricing-dialog')
  ] as const satisfies readonly BackgroundModuleWarmupLoader[];
}

async function warmLoaders(
  loaders: readonly BackgroundModuleWarmupLoader[],
  waitForWarmupSlot: WaitForWarmupSlot,
  timeoutMs?: number
) {
  for (const loadModule of loaders) {
    await waitForWarmupSlot(timeoutMs);
    await loadModule().catch(handleRecoverableAssetLoadError);
  }
}

export async function warmBackgroundModules(
  options: WarmBackgroundModulesOptions
) {
  await warmLoaders(
    options.globalInteractiveBackgroundModuleWarmupLoaders,
    options.waitForWarmupSlot
  );
  await warmLoaders(
    lightBackgroundModuleWarmupLoaders,
    options.waitForWarmupSlot
  );
}

export async function warmRouteInteractiveModules(
  options: WarmRouteInteractiveModulesOptions
) {
  await warmLoaders(
    routeInteractiveBackgroundModuleWarmupLoaders,
    options.waitForWarmupSlot
  );

  if (!options.isConnectionWarmupAllowed()) {
    return;
  }

  await options.waitForWarmupSlot(4000);
  await warmLoaders(
    heavyBackgroundModuleWarmupLoaders,
    options.waitForWarmupSlot,
    2500
  );
}
