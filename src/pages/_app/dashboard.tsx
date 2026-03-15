import { PermissionGate } from '@/components/common/permission-gate';
import { getRouteApi } from '@tanstack/react-router';
import { AllPatientsTableSection } from '@/components/pages/_app/dashboard/all-patients-table-section/all-patients-table-section';
import { KpiCardsSection } from '@/components/pages/_app/dashboard/kpi-cards-section/kpi-cards-section';
import { PopularTreatmentsSection } from '@/components/pages/_app/dashboard/popular-treatments-section/popular-treatments-section';
import { StockAvailabilitySection } from '@/components/pages/_app/dashboard/stock-availability-section/stock-availability-section';
import { TodayVisitsSection } from '@/components/pages/_app/dashboard/today-visits-section/today-visits-section';
import { TotalVisitorsSection } from '@/components/pages/_app/dashboard/total-visitors-section/total-visitors-section';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useStockAvailabilitySection } from '@/hooks/pages/_app/dashboard/stock-availability-section';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const routeApi = getRouteApi('/_app/dashboard');

export function DashboardPage() {
  const loaderData = routeApi.useLoaderData();
  const stockAvailabilitySection = useStockAvailabilitySection();
  const useVisits = useUserPreferencesStore((s) => s.appearance.useVisits);

  return (
    <div className="flex flex-col gap-y-2.5 xl:grid xl:grid-cols-[1fr_clamp(250px,25%,400px)] gap-2.5 md:gap-4 xl:gap-y-6 xl:gap-x-4 p-2.5 md:p-6">
      <div className="order-1 xl:col-start-1 -mx-2.5 md:-mx-6 lg:mx-0 xl:!-mb-1">
        <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
          <KpiCardsSection showInitialSkeleton={loaderData.showInitialSkeleton} />
        </PermissionGate>
      </div>
      <div className="order-2 xl:col-start-1 min-w-0">
        <PermissionGate permission={PERMISSIONS.INVOICES_READ}>
          <TotalVisitorsSection />
        </PermissionGate>
      </div>
      <div className="order-3 xl:col-start-2 xl:row-start-1 xl:row-span-3 flex flex-col gap-2.5 md:gap-4 min-h-0">
        <div className="flex flex-col sm:flex-row xl:flex-col gap-2.5 md:gap-4 sm:items-stretch min-h-0">
          {useVisits && (
            <div className="w-full sm:w-1/2 xl:w-full sm:flex min-h-0">
              <PermissionGate permission={PERMISSIONS.MY_VISITS_READ}>
                <TodayVisitsSection />
              </PermissionGate>
            </div>
          )}
          <div className="w-full sm:w-1/2 xl:w-full sm:flex min-h-0">
            <PermissionGate permission={PERMISSIONS.STOCK_READ}>
              <StockAvailabilitySection
                stockAvailabilitySection={stockAvailabilitySection}
              />
            </PermissionGate>
          </div>
        </div>
        <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
          <PopularTreatmentsSection />
        </PermissionGate>
      </div>
      <div className="order-4 xl:col-start-1">
        <PermissionGate permission={PERMISSIONS.PATIENTS_READ}>
          <AllPatientsTableSection
            showInitialSkeleton={loaderData.showInitialSkeleton}
          />
        </PermissionGate>
      </div>
    </div>
  );
}
