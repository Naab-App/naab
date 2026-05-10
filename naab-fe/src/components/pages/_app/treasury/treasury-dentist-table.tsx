import { DentistEarningsTable } from '@/components/common/dentist-earnings-table';
import { useTreasury } from '@/hooks/pages/_app/treasury/treasury';

export function TreasuryDentistTable() {
  const treasury = useTreasury();

  return (
    <DentistEarningsTable
      dentists={treasury.summary?.byDentist ?? []}
      translationPrefix="treasury.dentistEarnings"
    />
  );
}
