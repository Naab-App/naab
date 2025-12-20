import { PageLayout } from '@/components/common/page-layout';
import {
  AllCustomersTableSection,
  KpiCardsSection,
  PatientTypeRadarSection,
  TotalVisitorsSection
} from '@/components/pages/_app/dashboard';
import { AIReservationsSection } from '@/components/pages/_app/dashboard/ai-reservations-section/ai-reservations-section';
import { TodayAppointmentsSection } from '@/components/pages/_app/dashboard/today-appointments-section/today-appointments-section';

export function DashboardPage() {
  return (
    <PageLayout>
      <div className="flex flex-col gap-y-4 p-6 w-full">
        {/* <GreetingSection /> */}
        <div className="flex gap-x-4">
          <div className="w-3/4 flex flex-col gap-y-6">
            <KpiCardsSection />
            <TotalVisitorsSection />
            <AllCustomersTableSection />
          </div>
          <div className="w-1/4 flex flex-col gap-y-6">
            <TodayAppointmentsSection />
            <PatientTypeRadarSection />
            <AIReservationsSection />
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
