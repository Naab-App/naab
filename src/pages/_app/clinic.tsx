import { ClinicStatsSection } from '@/components/pages/_app/clinic/clinic-stats-section';
import { ClinicTableSection } from '@/components/pages/_app/clinic/clinic-table-section';

export function ClinicPage() {
  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      <div className="flex gap-y-6 pt-6 w-full shrink-0">
        <ClinicStatsSection />
      </div>
      <ClinicTableSection />
    </div>
  );
}
