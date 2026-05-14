import {
  PermissionGate,
  usePermissionGate
} from '@/components/common/permission-gate';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog';
import { RestockDialog } from '@/components/dialogts/common/restock-dialog/restock-dialog';
import { AllPatientsTableSection } from '@/components/pages/_app/dashboard/all-patients-table-section/all-patients-table-section';
import { KpiCardsSection } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-cards-section';
import { PopularTreatmentsSection } from '@/components/pages/_app/dashboard/popular-treatments-section/popular-treatments-section';
import { StockAvailabilitySection } from '@/components/pages/_app/dashboard/stock-availability-section/stock-availability-section';
import { TodayVisitsSection } from '@/components/pages/_app/dashboard/today-visits-section/today-visits-section';
import { TotalVisitorsSection } from '@/components/pages/_app/dashboard/total-visitors-section/total-visitors-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useStockAvailabilitySection } from '@/hooks/pages/_app/dashboard/stock-availability-section';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard/today-visits-section';
import { useUserPreferencesStore } from '@/stores/user-preferences';

export function DashboardPage() {
  const canReadDashboard = usePermissionGate({
    permission: PERMISSIONS.DASHBOARD_READ
  });
  const stockAvailabilitySection = useStockAvailabilitySection({
    enabled: canReadDashboard
  });
  const todayVisits = useTodayVisitsSection();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);
  const { isBelow } = useBreakpoint();
  const isBelowMd = isBelow('md');

  const shouldShowTodayVisits =
    useVisits && !(isBelowMd && !todayVisits.isLoading && todayVisits.isEmpty);

  const shouldShowStockAvailability =
    canReadDashboard &&
    !(
      isBelowMd &&
      !stockAvailabilitySection.stockOverviewQuery.isLoading &&
      stockAvailabilitySection.criticalItems.length === 0
    );

  return (
    <div className="flex flex-col gap-y-2.5 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(320px,400px)] xl:content-start xl:items-start gap-2.5 md:gap-4 xl:gap-y-6 xl:gap-x-4 p-2.5 md:p-6">
      <div className="order-1 xl:col-start-1 -mx-2.5 md:-mx-6 lg:mx-0 xl:!-mb-1">
        <KpiCardsSection />
      </div>
      <div className="order-2 xl:col-start-1 min-w-0">
        <TotalVisitorsSection />
      </div>
      <div className="order-3 xl:col-start-2 xl:row-start-1 xl:row-span-3 xl:self-start flex flex-col gap-2.5 md:gap-4 min-h-0">
        <div className="flex flex-col sm:flex-row xl:flex-col gap-2.5 md:gap-4 sm:items-stretch min-h-0">
          {shouldShowTodayVisits && (
            <div className="w-full sm:w-1/2 xl:w-full sm:flex min-h-0">
              <TodayVisitsSection todayVisits={todayVisits} />
            </div>
          )}
          {shouldShowStockAvailability && (
            <div className="w-full sm:w-1/2 xl:w-full sm:flex min-h-0">
              <StockAvailabilitySection
                stockAvailabilitySection={stockAvailabilitySection}
              />
            </div>
          )}
        </div>
        <PermissionGate permission={PERMISSIONS.DASHBOARD_READ}>
          <PopularTreatmentsSection />
        </PermissionGate>
      </div>
      <div className="order-4 xl:col-start-1">
        <AllPatientsTableSection />
      </div>
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
      {canReadDashboard ? (
        <RestockDialog restockDialog={stockAvailabilitySection.restockDialog} />
      ) : null}
    </div>
  );
}
