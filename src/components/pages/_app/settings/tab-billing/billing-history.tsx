import { DataTablePage } from '@/components/common/data-table/data-table-page';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface BillingHistoryProps {
  billing: BillingHook;
  showInitialSkeleton?: boolean;
}

export function BillingHistory(props: BillingHistoryProps) {
  return (
    <DataTablePage
      tableId="billing-history"
      columns={props.billing.columns}
      data={props.billing.data}
      labels={props.billing.labels}
      containerClassName="px-0"
      isLoading={props.billing.isLoading}
      showInitialSkeleton={props.showInitialSkeleton}
    />
  );
}
