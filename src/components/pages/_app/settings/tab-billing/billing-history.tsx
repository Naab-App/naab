import { DataTablePage } from '@/components/common/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface BillingHistoryProps {
  billing: BillingHook;
}

export function BillingHistory(props: BillingHistoryProps) {
  if (props.billing.isLoading) {
    return <Skeleton className="h-48 rounded-xl" />;
  }
  return (
    <DataTablePage
      columns={props.billing.columns}
      data={props.billing.data}
      action={props.billing.action}
      labels={props.billing.labels}
      containerClassName="px-0"
    />
  );
}
