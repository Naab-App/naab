import { useMemo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';
import type { BillingHistorySubscriptionInfo } from '@/hooks/pages/_app/settings/billing-history-table';

export interface BillingHistoryPropsHook {
  billing: BillingHook;
}

export function useBillingHistory(props: BillingHistoryPropsHook) {
  const dataTablePageProps = useMemo(
    (): DataTablePageProps<BillingHistorySubscriptionInfo, unknown> => ({
      embedded: true,
      tableId: 'billing-history',
      columns: props.billing.columns,
      data: props.billing.data,
      action: props.billing.action,
      labels: props.billing.labels,
      hideSearch: true,
      containerClassName: 'px-0'
    }),
    [
      props.billing.action,
      props.billing.columns,
      props.billing.data,
      props.billing.labels
    ]
  );

  return {
    isLoading: props.billing.isLoading,
    dataTablePageProps
  };
}
