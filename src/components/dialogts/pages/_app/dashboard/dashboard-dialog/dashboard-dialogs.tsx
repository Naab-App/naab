import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { RestockDialog } from '@/components/dialogts/common/restock-dialog/restock-dialog';
import type { StockAvailabilitySectionHook } from '@/hooks/pages/_app/dashboard/stock-availability-section';
import type { TodayVisitsSectionHook } from '@/hooks/pages/_app/dashboard/today-visits-section';

interface DashboardDialogsProps {
  todayVisits: TodayVisitsSectionHook;
  stockAvailabilitySection: StockAvailabilitySectionHook;
}

export function DashboardDialogs(props: DashboardDialogsProps) {
  return (
    <>
      <DeleteVisitDialog dialog={props.todayVisits.deleteVisitDialog} />
      <RestockDialog
        restockDialog={props.stockAvailabilitySection.restockDialog}
      />
    </>
  );
}
