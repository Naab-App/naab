import { useNavigate, useSearch } from '@tanstack/react-router';

import { NavigateToVisitDialog } from '@/components/common/navigate-to-visit-dialog';
import { PageLayout } from '@/components/common/page-layout';
import { PermissionGate } from '@/components/common/permission-gate';
import {
  PricingDialog,
  SubscriptionCancelDialog,
  SubscriptionSuccessDialog
} from '@/components/common/pricing-dialog';
import {
  AllCustomersTableSection,
  KpiCardsSection,
  PopularTreatmentsSection,
  TotalVisitorsSection
} from '@/components/pages/_app/dashboard';
import { StockAvailabilitySection } from '@/components/pages/_app/dashboard/stock-availability-section/stock-availability-section';
import { TodayVisitsSection } from '@/components/pages/_app/dashboard/today-visits-section/today-visits-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePricingDialog } from '@/hooks/common/pricing-dialog';

export function DashboardPage() {
  const { subscription } = useSearch({ from: '/_app/dashboard' });
  const navigate = useNavigate();
  const pricingDialog = usePricingDialog();

  const isCancelDialogOpen = subscription === 'cancelled';
  const isSuccessDialogOpen = subscription === 'success';

  const handleDialogClose = (open: boolean) => {
    if (!open) {
      navigate({ to: '/dashboard', search: {} });
    }
  };

  const handleTryAgain = () => {
    navigate({ to: '/dashboard', search: {} });
    pricingDialog.setOpen(true);
  };

  const handleGoToSettings = () => {
    navigate({ to: '/settings' });
  };

  return (
    <PageLayout>
      <div className="flex flex-col gap-y-2.5 md:gap-y-4 p-2.5 md:p-6 w-full">
        <div className="flex flex-col xl:grid xl:grid-cols-[1fr_clamp(250px,25%,400px)] gap-2.5 md:gap-4 xl:gap-y-6 xl:gap-x-4">
          <div className="order-1 xl:col-start-1">
            <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
              <KpiCardsSection />
            </PermissionGate>
          </div>
          <div className="order-2 xl:col-start-1">
            <TotalVisitorsSection />
          </div>
          <div className="order-3 xl:col-start-2 xl:row-start-1 xl:row-span-3 flex flex-col gap-2.5 md:gap-4">
            <div className="flex flex-col sm:flex-row xl:flex-col gap-2.5 md:gap-4 sm:items-stretch">
              <div className="w-full sm:w-1/2 xl:w-full sm:flex">
                <PermissionGate permission={PERMISSIONS.VISITS_READ}>
                  <TodayVisitsSection />
                </PermissionGate>
              </div>
              <div className="w-full sm:w-1/2 xl:w-full sm:flex">
                <PermissionGate permission={PERMISSIONS.STOCK_READ}>
                  <StockAvailabilitySection />
                </PermissionGate>
              </div>
            </div>
            <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
              <PopularTreatmentsSection />
            </PermissionGate>
          </div>
          <div className="order-4 xl:col-start-1">
            <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
              <AllCustomersTableSection />
            </PermissionGate>
          </div>
        </div>
      </div>

      <SubscriptionCancelDialog
        open={isCancelDialogOpen}
        onOpenChange={handleDialogClose}
        onTryAgain={handleTryAgain}
      />
      <SubscriptionSuccessDialog
        open={isSuccessDialogOpen}
        onOpenChange={handleDialogClose}
        onGoToSettings={handleGoToSettings}
      />
      <PricingDialog pricingDialog={pricingDialog} />
      <NavigateToVisitDialog />
    </PageLayout>
  );
}
