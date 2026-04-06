import { CalendarBlankIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ScrollableListContainer } from '@/components/common/scrollable-list-container';
import { DeleteVisitDialog } from '@/components/dialogts/common/delete-visit-dialog/delete-visit-dialog';
import { TodayVisitsSkeleton } from '@/components/pages/_app/dashboard/today-visits-section/today-visits-skeleton';
import { Visit } from '@/components/pages/_app/dashboard/today-visits-section/visit';
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard/today-visits-section';

const FADE_TRANSITION = { duration: 0.2, ease: 'easeInOut' } as const;

export function TodayVisitsSection() {
  const { t } = useTranslation();
  const todayVisits = useTodayVisitsSection();

  return (
    <>
      <Card gap="dashboard" className="max-h-97 flex-1 w-full">
        <CardHeader className="flex flex-col gap-y-0">
          <CardTitle>{t('dashboard.todayVisits.title')}</CardTitle>
          <CardDescription className="hidden md:block">
            {t('dashboard.todayVisits.subtitle')}
          </CardDescription>
        </CardHeader>
        <ScrollableListContainer
          className="flex flex-col gap-y-2 p-0"
          containerProps={{ 'data-slot': 'card-content' }}
          topHint={false}
        >
          <AnimatePresence mode="wait" initial={false}>
            {todayVisits.isLoading ? (
              <motion.div
                key="skeleton"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE_TRANSITION}
              >
                <TodayVisitsSkeleton />
              </motion.div>
            ) : todayVisits.isEmpty ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE_TRANSITION}
              >
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CalendarBlankIcon
                        weight="duotone"
                        className="size-5"
                      />
                    </EmptyMedia>
                    <EmptyTitle>
                      {t('dashboard.todayVisits.empty.title')}
                    </EmptyTitle>
                    <EmptyDescription>
                      {t('dashboard.todayVisits.empty.description')}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                className="flex flex-col gap-y-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={FADE_TRANSITION}
              >
                {todayVisits.visits.map((visit) => (
                  <Visit
                    key={visit.id}
                    visit={visit}
                    todayVisits={todayVisits}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </ScrollableListContainer>
      </Card>
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
    </>
  );
}
