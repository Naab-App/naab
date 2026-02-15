import { useState } from 'react';
import { ChartPolarIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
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
import { usePopularTreatmentsSection } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { cn } from '@/utils/common/cn';

export function PopularTreatmentsSection() {
  const { t } = useTranslation();
  const popularTreatmentsSection = usePopularTreatmentsSection();
  const [isExpanded, setIsExpanded] = useState(false);

  const hasExpandableItems =
    popularTreatmentsSection.treatments.length > VISIBLE_ITEM_COUNT_COLLAPSED;
  const isClickable =
    !popularTreatmentsSection.isLoading &&
    !popularTreatmentsSection.isEmpty &&
    hasExpandableItems;

  return (
    <Card
      className={cn('w-full', isClickable && 'cursor-pointer')}
      onClick={isClickable ? () => setIsExpanded((prev) => !prev) : undefined}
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
        {popularTreatmentsSection.isLoading ? (
          <div className="flex items-center justify-center h-full min-h-32">
            <LoadingSpinner size="sm" />
          </div>
        ) : popularTreatmentsSection.isEmpty ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ChartPolarIcon weight="duotone" className="size-4 md:size-5" />
              </EmptyMedia>
              <EmptyTitle>
                {t('dashboard.popularTreatments.emptyTitle')}
              </EmptyTitle>
              <EmptyDescription>
                {t('dashboard.popularTreatments.emptyDescription')}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <TreatmentList
            treatments={popularTreatmentsSection.treatments}
            isExpanded={isExpanded}
          />
        )}
      </CardContent>
    </Card>
  );
}
