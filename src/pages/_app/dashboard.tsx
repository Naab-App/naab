import { useNavigate, useSearch } from '@tanstack/react-router';

import { NavigateToAppointmentDialog } from '@/components/common/navigate-to-appointment-dialog';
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
  PatientTypeRadarSection,
  TotalVisitorsSection
} from '@/components/pages/_app/dashboard';
import { PatientMixSection } from '@/components/pages/_app/dashboard/patient-mix-section/patient-mix-section';
import { StockAvailabilitySection } from '@/components/pages/_app/dashboard/stock-availability-section/stock-availability-section';
import { TodayAppointmentsSection } from '@/components/pages/_app/dashboard/today-appointments-section/today-appointments-section';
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
        <div className="flex flex-col xl:flex-row gap-2.5 md:gap-4 xl:gap-x-4">
          <div className="w-full xl:w-3/4 flex flex-col gap-y-3.5 md:gap-y-6">
            <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
              <KpiCardsSection />
            </PermissionGate>
            <TotalVisitorsSection />
            <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
              <AllCustomersTableSection />
            </PermissionGate>
          </div>
          <div className="w-full xl:w-1/4 flex flex-col gap-2.5 md:gap-4">
            <div className="flex flex-col sm:flex-row xl:flex-col gap-2.5 md:gap-4 sm:items-stretch">
              <div className="w-full sm:w-1/2 xl:w-full sm:flex">
                <PermissionGate permission={PERMISSIONS.APPOINTMENTS_READ}>
                  <TodayAppointmentsSection />
                </PermissionGate>
              </div>
              <div className="w-full sm:w-1/2 xl:w-full sm:flex">
                <PermissionGate permission={PERMISSIONS.STOCK_READ}>
                  <StockAvailabilitySection />
                </PermissionGate>
              </div>
            </div>
            <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
              <PatientMixSection />
            </PermissionGate>
            <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
              <PatientTypeRadarSection />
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
      <NavigateToAppointmentDialog />
    </PageLayout>
  );
}
