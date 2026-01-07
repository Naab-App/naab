import { useNavigate, useSearch } from '@tanstack/react-router';

import { AppointmentDetailsDialog } from '@/components/common/appointment-details-dialog';
import { PageLayout } from '@/components/common/page-layout';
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
import { AIReservationsSection } from '@/components/pages/_app/dashboard/ai-reservations-section/ai-reservations-section';
import { TodayAppointmentsSection } from '@/components/pages/_app/dashboard/today-appointments-section/today-appointments-section';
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
      <div className="flex flex-col gap-y-4 p-6 w-full">
        {/* <GreetingSection /> */}
        <div className="flex gap-x-4">
          <div className="w-3/4 flex flex-col gap-y-6">
            <KpiCardsSection />
            <TotalVisitorsSection />
            <AllCustomersTableSection />
          </div>
          <div className="w-1/4 flex flex-col gap-y-6">
            <TodayAppointmentsSection />
            <PatientTypeRadarSection />
            <AIReservationsSection />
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
      <AppointmentDetailsDialog />
    </PageLayout>
  );
}
