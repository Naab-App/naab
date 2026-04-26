import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface BillingHistoryProps {
  billing: BillingHook;
}

export function BillingHistory(props: BillingHistoryProps) {
  if (props.billing.isLoading) {
    return (
      <div className="flex items-center justify-center h-48">
        <LoadingSpinner size="md" />
      </div>
    );
  }

  return (
    <DataTablePage
      tableId="billing-history"
      columns={props.billing.columns}
      data={props.billing.data}
      action={props.billing.action}
      labels={props.billing.labels}
      containerClassName="px-0"
      savedFiltersFeature="settings-billing-subscriptions"
    />
  );
}
