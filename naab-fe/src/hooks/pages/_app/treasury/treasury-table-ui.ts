import { useMemo } from 'react';
import { useDentistEarningsColumns } from '@/hooks/common/table-columns/dentist-earnings-columns';
import { useRecentTransactionsColumns } from '@/hooks/common/table-columns/recent-transactions-columns';
import {
  buildTreasuryTableLabels,
  buildTreasuryTableTabs
} from '@/hooks/pages/_app/treasury/treasury-table-labels';
import { useTranslation } from 'react-i18next';

export function useTreasuryTableUi() {
  const { t } = useTranslation();

  const dentistColumns = useDentistEarningsColumns({
    translationPrefix: 'treasury.tables.topDoctors'
  });

  const transactionColumns = useRecentTransactionsColumns({
    translationPrefix: 'treasury.tables.transactions'
  });

  const tabs = useMemo(() => buildTreasuryTableTabs(t), [t]);
  const labels = useMemo(() => buildTreasuryTableLabels(t), [t]);

  return {
    dentistColumns,
    transactionColumns,
    tabs,
    labels
  };
}
