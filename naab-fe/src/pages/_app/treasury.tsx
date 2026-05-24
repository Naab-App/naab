import { TreasuryStatsSection } from '@/components/pages/_app/treasury/treasury-stats-section';
import { TreasuryTableSection } from '@/components/pages/_app/treasury/treasury-table-section';
import { useTreasuryTableSection } from '@/hooks/pages/_app/treasury/treasury-table-section';

export function TreasuryPage() {
  const treasuryTableSection = useTreasuryTableSection();

  return (
    <>
      <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full">
        <TreasuryStatsSection />
      </div>
      <TreasuryTableSection treasuryTableSection={treasuryTableSection} />
    </>
  );
}
