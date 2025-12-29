import { useTranslation } from 'react-i18next';

import { DataTablePage } from '@/components/common/data-table';
import { Skeleton } from '@/components/ui/skeleton';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface BillingHistoryProps {
  billing: BillingHook;
}

interface BillingHistoryComponentProps {
  props: BillingHistoryProps;
}

export function BillingHistory(props: BillingHistoryComponentProps) {
  const historyProps = props.props;
  const { t } = useTranslation();

  if (historyProps.billing.isLoading) {
    return <Skeleton className="h-48 rounded-xl" />;
  }

  const dataTableProps = {
    columns: historyProps.billing.columns,
    data: historyProps.billing.data,
    action: historyProps.billing.action,
    labels: historyProps.billing.labels,
    pageSize: 8,
    containerClassName: 'px-0'
  };

  return <DataTablePage props={dataTableProps} />;
}
