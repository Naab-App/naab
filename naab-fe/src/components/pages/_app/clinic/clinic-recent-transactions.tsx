import { RecentTransactionsCard } from '@/components/common/recent-transactions-card';
import { useClinic } from '@/hooks/pages/_app/clinic/clinic';

export function ClinicRecentTransactions() {
  const clinic = useClinic();

  return (
    <RecentTransactionsCard
      transactions={clinic.summary?.recentTransactions ?? []}
      translationPrefix="clinic.recentTransactions"
    />
  );
}
