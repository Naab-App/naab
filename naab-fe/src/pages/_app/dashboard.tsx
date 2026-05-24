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
    <div className="flex flex-col gap-y-2.5 md:gap-4 xl:flex-row xl:items-start xl:gap-x-4 p-2.5 md:p-6">
      <div className="contents xl:flex xl:min-w-0 xl:flex-1 xl:flex-col xl:gap-y-6">
        <div className="order-1 xl:order-none -mx-2.5 md:-mx-6 lg:mx-0 xl:!-mb-1">
          <KpiCardsSection />
        </div>
        <div className="order-2 xl:order-none min-w-0">
          <TotalVisitorsSection />
        </div>
        <div className="order-4 xl:order-none">
          <AllPatientsTableSection />
        </div>
      </div>
      <div className="order-3 xl:order-none flex w-full flex-col gap-2.5 md:gap-4 xl:w-[min(100%,400px)] xl:min-w-80 xl:max-w-[400px] xl:shrink-0">
        <div className="flex min-h-0 flex-col gap-2.5 sm:flex-row sm:items-stretch md:gap-4 xl:flex-col xl:items-stretch">
          {shouldShowTodayVisits && (
            <div className="w-full min-h-0 sm:flex sm:w-1/2 xl:w-full">
              <TodayVisitsSection todayVisits={todayVisits} />
            </div>
          )}
          {shouldShowStockAvailability && (
            <div className="w-full min-h-0 sm:flex sm:w-1/2 xl:w-full">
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
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
      {canReadDashboard ? (
        <RestockDialog restockDialog={stockAvailabilitySection.restockDialog} />
      ) : null}
    </div>
  );
}
