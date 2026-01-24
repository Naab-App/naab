import { PageLayout } from '@/components/common/page-layout';
import { TreasuryStatsSection } from '@/components/pages/_app/treasury/treasury-stats-section';
import { TreasuryTableSection } from '@/components/pages/_app/treasury/treasury-table-section';

export function TreasuryPage() {
  return (
    <PageLayout>
      <div className="flex flex-col gap-y-4 md:gap-y-6 p-4 md:p-6 pb-0 w-full">
        <TreasuryStatsSection />
      </div>
      <TreasuryTableSection />
    </PageLayout>
  );
}
