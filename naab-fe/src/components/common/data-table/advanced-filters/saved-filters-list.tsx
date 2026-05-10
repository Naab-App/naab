import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import {
  BookmarkSimpleIcon,
  FunnelIcon,
  SpinnerGapIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia
} from '@/components/ui/empty';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { cn } from '@/utils/common/cn';
import { resolveSavedFilterData } from '@/utils/common/saved-filter-data';

interface SavedFiltersListProps {
  advancedFilters: AdvancedFiltersResultHook;
  onFilterLoaded?: () => void;
}

function SavedFilterCard(props: {
  filter: SavedFilterResponse;
  isActive: boolean;
  isFullWidth?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className={cn(
        'flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-start transition-all duration-150 cursor-pointer',
        'hover:border-primary/40 hover:bg-primary/4',
        props.isActive
          ? 'border-primary/50 bg-primary/6 ring-1 ring-primary/20'
          : 'border-border-default bg-background-base',
        props.isFullWidth && 'col-span-2'
      )}
    >
      <BookmarkSimpleIcon
        weight={props.isActive ? 'fill' : 'regular'}
        className={cn(
          'size-4 shrink-0',
          props.isActive ? 'text-primary' : 'text-text-tertiary'
        )}
      />
      <TruncateText className="text-sm font-medium text-text-primary">
        {props.filter.name}
      </TruncateText>
    </button>
  );
}

export function SavedFiltersList(props: SavedFiltersListProps) {
  const { t } = useTranslation();
  const feature = props.advancedFilters.feature;
  const savedFilter = props.advancedFilters.savedFilter;

  const { data: filters, isLoading } = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );

  const handleSelectFilter = (filter: SavedFilterResponse) => {
    const filterData = resolveSavedFilterData(filter.filterData);
    if (!filterData.root) return;

    props.advancedFilters.loadFilter(
      filterData.root,
      {
        id: filter.id,
        name: filter.name
      },
      filterData.context,
      'manual'
    );
    props.onFilterLoaded?.();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10 px-6">
        <SpinnerGapIcon className="size-5 text-text-tertiary animate-spin" />
      </div>
    );
  }

  if (!filters || filters.length === 0) {
    return (
      <Empty className="min-w-sm">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FunnelIcon weight="duotone" />
          </EmptyMedia>
          <EmptyDescription>
            {t('common.advancedFilter.noSavedFilters')}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col min-w-sm">
      <div className="px-4 pt-3.5 pb-2">
        <p className="text-xs font-medium text-text-tertiary uppercase tracking-wide">
          {t('common.advancedFilter.savedFilters')}
        </p>
      </div>
      <ScrollArea className="max-h-64">
        <div className="grid grid-cols-2 gap-2 px-4 pb-4">
          {filters.map((filter, index) => (
            <SavedFilterCard
              key={filter.id}
              filter={filter}
              isActive={savedFilter?.id === filter.id}
              isFullWidth={
                filters.length % 2 !== 0 && index === filters.length - 1
              }
              onClick={() => handleSelectFilter(filter)}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
