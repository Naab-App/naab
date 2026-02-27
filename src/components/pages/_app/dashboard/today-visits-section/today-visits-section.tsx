import { useRef } from 'react';
import { CalendarBlankIcon, CaretDownIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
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
import { useBottomScrollAwareness } from '@/hooks/common/use-bottom-scroll-awareness';
import { useTodayVisitsSection } from '@/hooks/pages/_app/dashboard/today-visits-section';
import { cn } from '@/utils/common/cn';

const FADE_TRANSITION = { duration: 0.2, ease: 'easeInOut' } as const;

export function TodayVisitsSection() {
  const { t } = useTranslation();
  const todayVisits = useTodayVisitsSection();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const showBelowAwareness = useBottomScrollAwareness(scrollContainerRef);

  return (
    <>
      <Card gap="dashboard" className="max-h-97 flex-1 w-full">
        <CardHeader className="flex flex-col gap-y-0">
          <CardTitle>{t('dashboard.todayVisits.title')}</CardTitle>
          <CardDescription>
            {t('dashboard.todayVisits.subtitle')}
          </CardDescription>
        </CardHeader>
        <div className="relative flex-1 min-h-0">
          <div
            ref={scrollContainerRef}
            data-slot="card-content"
            className="flex flex-col gap-y-2 h-full overflow-y-auto hide-scrollbar p-0"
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
          </div>
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center transition-opacity duration-300',
              showBelowAwareness ? 'opacity-100' : 'opacity-0'
            )}
          >
            <CaretDownIcon
              className="size-4 text-text-secondary animate-scroll-hint-down"
              weight="bold"
            />
          </div>
        </div>
      </Card>
      <DeleteVisitDialog dialog={todayVisits.deleteVisitDialog} />
    </>
  );
}
