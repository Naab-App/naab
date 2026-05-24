import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { BillingSectionLoading } from '@/components/pages/_app/settings/tab-billing/billing-section-loading';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';
import { useBillingHistory } from '@/hooks/pages/_app/settings/billing-history';

interface BillingHistoryProps {
  billing: BillingHook;
}

export function BillingHistory(props: BillingHistoryProps) {
  const billingHistory = useBillingHistory(props);

  if (billingHistory.isLoading) {
    return <BillingSectionLoading />;
  }

  return <DataTablePage {...billingHistory.dataTablePageProps} />;
}
