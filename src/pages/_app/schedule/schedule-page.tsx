import { DotsThreeVerticalIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { PageLayout } from '@/components/common/page-layout';
import { Button } from '@/components/ui/button';
import { useSchedulePage } from '@/hooks/pages/_app/schedule';
import { ScheduleSection } from '@/pages/_app/schedule/components/schedule-section';

export function SchedulePage() {
  const { t } = useTranslation();
  const schedule = useSchedulePage();

  const allEmpty =
    schedule.current.count === 0 &&
    schedule.upcoming.count === 0 &&
    schedule.finished.count === 0;

  const currentExpanded = allEmpty || schedule.current.count > 0;
  const upcomingExpanded = schedule.upcoming.count > 0;
  const finishedExpanded =
    schedule.finished.count > 0 &&
    schedule.current.count === 0 &&
    schedule.upcoming.count === 0;

  return (
    <PageLayout>
      <div className="mx-auto w-full max-w-lg">
        <header className="flex items-center justify-between px-3 pt-4 pb-3">
          <h1 className="text-xl font-semibold text-text-primary">
            {t('schedulePage.title')}
          </h1>
          <Button
            variant="outline"
            size="equal"
            aria-label={t('common.menu')}
            onClick={() => {
              // Placeholder for future actions menu
            }}
          >
            <DotsThreeVerticalIcon className="size-5" />
          </Button>
        </header>

        <div className="flex flex-col gap-4 px-3 pb-10">
          {schedule.isLoading ? (
            <div className="py-10 flex justify-center">
              <LoadingSpinner size="md" />
            </div>
          ) : (
            <>
              <ScheduleSection
                title={t('schedulePage.current')}
                count={schedule.current.count}
                appointments={schedule.current.groups}
                defaultExpanded={currentExpanded}
              />
              <ScheduleSection
                title={t('schedulePage.upcoming')}
                count={schedule.upcoming.count}
                appointments={schedule.upcoming.groups}
                defaultExpanded={upcomingExpanded}
              />
              <ScheduleSection
                title={t('schedulePage.finished')}
                count={schedule.finished.count}
                appointments={schedule.finished.groups}
                defaultExpanded={finishedExpanded}
              />
            </>
          )}
        </div>
      </div>
    </PageLayout>
  );
}
