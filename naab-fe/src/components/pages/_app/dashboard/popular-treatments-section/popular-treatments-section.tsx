import { useMemo, useState } from 'react';
import { ChartPolarIcon } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { TreatmentList } from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list';
import { VISIBLE_ITEM_COUNT_COLLAPSED } from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/constants';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePopularTreatmentsSection } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { cn } from '@/utils/common/cn';

const FADE_TRANSITION = { duration: 0.2, ease: 'easeInOut' } as const;

export function PopularTreatmentsSection() {
  const { t } = useTranslation();
  const popularTreatmentsSection = usePopularTreatmentsSection();
  const [isExpanded, setIsExpanded] = useState(false);
  const { bindPress } = useMouseImmediatePress();
  const expandTogglePress = useMemo(
    () => bindPress(() => setIsExpanded((prev) => !prev)),
    [bindPress]
  );

  const hasExpandableItems =
    popularTreatmentsSection.treatments.length > VISIBLE_ITEM_COUNT_COLLAPSED;
  const isClickable =
    !popularTreatmentsSection.isLoading &&
    !popularTreatmentsSection.isEmpty &&
    hasExpandableItems;

  return (
    <Card
      className={cn('w-full select-none', isClickable && 'cursor-pointer')}
      {...(isClickable ? expandTogglePress : {})}
    >
      <CardHeader className="flex flex-row items-center justify-between p-0 md:p-0">
        <CardTitle className="flex flex-col gap-y-0">
          <p className="text-text-primary text-sm md:text-base font-semibold">
            {t('dashboard.popularTreatments.title')}
          </p>
          <p className="text-text-tertiary text-[10px] md:text-sm font-normal hidden md:block">
            {t('dashboard.popularTreatments.subtitle')}
          </p>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-y-3 p-0 md:p-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          {popularTreatmentsSection.isLoading ? (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={FADE_TRANSITION}
            >
              <div className="rounded-lg bg-background-surface px-3 py-2.5">
                <Skeleton className="h-7 w-full rounded-lg" />
              </div>
            </motion.div>
          ) : popularTreatmentsSection.isEmpty ? (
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
                    <ChartPolarIcon
                      weight="duotone"
                      className="size-4 md:size-5"
                    />
                  </EmptyMedia>
                  <EmptyTitle>
                    {t('dashboard.popularTreatments.emptyTitle')}
                  </EmptyTitle>
                  <EmptyDescription>
                    {t('dashboard.popularTreatments.emptyDescription')}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </motion.div>
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={FADE_TRANSITION}
            >
              <TreatmentList
                treatments={popularTreatmentsSection.treatments}
                isExpanded={isExpanded}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
