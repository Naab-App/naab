import { useState } from 'react';
import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import { api as convexApi } from '@/lib/convex/api';
import { invalidateConvexQueriesForFunctionNames } from '@/lib/convex/cache-updates';
import {
  BookmarkSimpleIcon,
  FunnelIcon,
  SpinnerGapIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { getFunctionName } from 'convex/server';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog/delete-confirmation-dialog';
import { TruncateText } from '@/components/common/truncate-text';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import { cn } from '@/utils/common/cn';
import { resolveSavedFilterData } from '@/utils/common/saved-filter-data';

interface SavedFiltersListProps {
  advancedFilters: AdvancedFiltersResultHook;
  onFilterLoaded?: () => void;
}

const SAVED_FILTER_QUERY_NAMES = new Set([
  getFunctionName(convexApi.savedFilters.list),
  getFunctionName(convexApi.savedFilters.get)
]);

function SavedFilterCard(props: {
  filter: SavedFilterResponse;
  isActive: boolean;
  isFullWidth?: boolean;
  onSelect: () => void;
  onDeleteClick: () => void;
  deleteDisabled: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        'flex min-w-0 items-stretch rounded-xl border transition-all duration-150',
        'hover:border-primary/40 hover:bg-primary/4',
        props.isActive
          ? 'border-primary/50 bg-primary/6 ring-1 ring-primary/20'
          : 'border-border-default bg-background-base',
        props.isFullWidth && 'col-span-2'
      )}
    >
      <button
        type="button"
        onClick={props.onSelect}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-start"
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
      <div className="flex shrink-0 items-center pe-2 ps-0">
        <IconButton
          type="button"
          variant="emptyDestructive"
          size="iconXs"
          tooltip={t('common.delete')}
          aria-label={t('common.delete')}
          disabled={props.deleteDisabled}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            props.onDeleteClick();
          }}
          icon={<TrashIcon weight="duotone" className="size-4" />}
        />
      </div>
    </div>
  );
}

export function SavedFiltersList(props: SavedFiltersListProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const feature = props.advancedFilters.feature;
  const savedFilter = props.advancedFilters.savedFilter;
  const [filterPendingDelete, setFilterPendingDelete] =
    useState<SavedFilterResponse | null>(null);

  const { data: filters, isLoading } = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );

  const deleteMutation = savedFiltersHooks.useDeleteSavedFilter();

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

  const refreshSavedFilterQueries = () => {
    void invalidateConvexQueriesForFunctionNames(
      queryClient,
      SAVED_FILTER_QUERY_NAMES
    );
  };

  const handleConfirmDelete = () => {
    if (!filterPendingDelete) {
      return;
    }

    const removedId = filterPendingDelete.id;

    deleteMutation.mutate(removedId, {
      onSuccess: () => {
        if (savedFilter?.id === removedId) {
          props.advancedFilters.clearAll();
        }
        refreshSavedFilterQueries();
      },
      onError: () => {
        toast.error(t('common.advancedFilter.deleteSavedFilterDialog.failed'));
      }
    });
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
    <>
      <div className="flex min-w-sm flex-col">
        <div className="px-4 pb-2 pt-3.5">
          <p className="text-xs font-medium uppercase tracking-wide text-text-tertiary">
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
                onSelect={() => handleSelectFilter(filter)}
                onDeleteClick={() => setFilterPendingDelete(filter)}
                deleteDisabled={deleteMutation.isPending}
              />
            ))}
          </div>
        </ScrollArea>
      </div>
      <DeleteConfirmationDialog
        open={filterPendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) {
            setFilterPendingDelete(null);
          }
        }}
        title={t('common.advancedFilter.deleteSavedFilterDialog.title')}
        description={
          filterPendingDelete
            ? t('common.advancedFilter.deleteSavedFilterDialog.description', {
                name: filterPendingDelete.name
              })
            : undefined
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
