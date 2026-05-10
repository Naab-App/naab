import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { BillingSectionLoading } from '@/components/pages/_app/settings/tab-billing/billing-section-loading';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface BillingHistoryProps {
  billing: BillingHook;
}

export function BillingHistory(props: BillingHistoryProps) {
  if (props.billing.isLoading) {
    return <BillingSectionLoading />;
  }

  return (
    <DataTablePage
      tableId="billing-history"
      columns={props.billing.columns}
      data={props.billing.data}
      action={props.billing.action}
      labels={props.billing.labels}
      searchFields={props.billing.searchFields}
      containerClassName="px-0"
      savedFiltersFeature="settings-billing-subscriptions"
    />
  );
}
