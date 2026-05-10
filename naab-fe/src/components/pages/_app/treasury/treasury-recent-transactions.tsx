import { RecentTransactionsCard } from '@/components/common/recent-transactions-card';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryRecentTransactions() {
  const treasury = useTreasury();

  return (
    <RecentTransactionsCard
      transactions={treasury.summary?.recentTransactions ?? []}
      translationPrefix="treasury.recentTransactions"
    />
  );
}
