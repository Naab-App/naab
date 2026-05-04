import { CalendarBlankIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { ScrollableListContainer } from '@/components/common/scrollable-list-container';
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
import type { TodayVisitsSectionHook } from '@/hooks/pages/_app/dashboard/today-visits-section';

const FADE_TRANSITION = { duration: 0.2, ease: 'easeInOut' } as const;

interface TodayVisitsSectionProps {
  todayVisits: TodayVisitsSectionHook;
}

export function TodayVisitsSection(props: TodayVisitsSectionProps) {
  const { t } = useTranslation();

  return (
    <Card gap="dashboard" className="max-h-97 flex-1 w-full min-w-80">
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
          {props.todayVisits.isLoading ? (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={FADE_TRANSITION}
            >
              <TodayVisitsSkeleton />
            </motion.div>
          ) : props.todayVisits.isEmpty ? (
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
                    <CalendarBlankIcon weight="duotone" className="size-5" />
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
              {props.todayVisits.visits.map((visit) => (
                <Visit
                  key={visit.id}
                  visit={visit}
                  todayVisits={props.todayVisits}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </ScrollableListContainer>
    </Card>
  );
}
