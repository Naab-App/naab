import { PermissionGate } from '@/components/common/permission-gate';
import { PageLayout } from '@/components/common/page-layout';
import { TreasuryStatsSection } from '@/components/pages/_app/treasury/treasury-stats-section';
import { TreasuryTableSection } from '@/components/pages/_app/treasury/treasury-table-section';
import { PERMISSIONS } from '@/constants/core/route-permissions';

export function TreasuryPage() {
  return (
    <PageLayout>
      <PermissionGate permission={PERMISSIONS.TREASURY_READ}>
        <div className="flex flex-col gap-y-3 md:gap-y-6 px-4 md:px-6 pt-4 md:pt-6 w-full">
          <TreasuryStatsSection />
        </div>
        <TreasuryTableSection />
      </PermissionGate>
    </PageLayout>
  );
}
