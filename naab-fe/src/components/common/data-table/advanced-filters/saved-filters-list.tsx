import { useState } from 'react';
import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import type { SavedFilterResponse } from '@/lib/convex/data/saved-filters';
import {
  BookmarkSimpleIcon,
  FunnelIcon,
  SpinnerGapIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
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

export function SavedFiltersList(props: SavedFiltersListProps) {
  const { t } = useTranslation();
  const feature = props.advancedFilters.feature;
  const savedFilter = props.advancedFilters.savedFilter;
  const [filterPendingDelete, setFilterPendingDelete] =
    useState<SavedFilterResponse | null>(null);

  const savedFiltersQuery = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );
  const filters = savedFiltersQuery.data as SavedFilterResponse[] | undefined;
  const isLoading = savedFiltersQuery.isLoading;
  const deleteMutation = savedFiltersHooks.useDeleteSavedFilter();

  const handleSelectFilter = (filter: SavedFilterResponse) => {
    const filterData = resolveSavedFilterData(filter.filterData);
    if (!filterData.root) return;

    props.advancedFilters.loadFilter(
      filterData.root,
      { id: filter.id, name: filter.name },
      filterData.context,
      'manual'
    );
    props.onFilterLoaded?.();
  };

  const handleConfirmDelete = () => {
    if (!filterPendingDelete) return;

    const removedId = filterPendingDelete.id;
    deleteMutation.mutate(removedId, {
      onSuccess: () => {
        if (savedFilter?.id === removedId) {
          props.advancedFilters.clearAll();
        }
      },
      onError: () => {
        toast.error(t('common.advancedFilter.deleteSavedFilterDialog.failed'));
      }
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center px-6 py-10">
        <SpinnerGapIcon className="size-5 animate-spin text-text-tertiary" />
      </div>
    );
  }

  if (!filters?.length) {
    return (
      <Empty className="min-w-sm">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FunnelIcon weight="duotone" />
          </EmptyMedia>
          <EmptyDescription>
            <TruncateText>
              {t('common.advancedFilter.noSavedFilters')}
            </TruncateText>
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <>
      <div className="flex min-w-sm flex-col">
        <div className="px-4 pb-2 pt-3.5">
          <TruncateText
            as="p"
            className="text-xs font-medium uppercase tracking-wide text-text-tertiary"
          >
            {t('common.advancedFilter.savedFilters')}
          </TruncateText>
        </div>
        <ScrollArea className="max-h-64">
          <div className="grid grid-cols-2 gap-2 px-4 pb-4">
            {filters.map((filter, index) => {
              const isActive = savedFilter?.id === filter.id;
              const isFullWidth =
                filters.length % 2 !== 0 && index === filters.length - 1;

              return (
                <div
                  key={filter.id}
                  className={cn(
                    'flex min-w-0 items-stretch rounded-xl border transition-all duration-150',
                    'hover:border-primary/40 hover:bg-primary/4',
                    isActive
                      ? 'border-primary/50 bg-primary/6 ring-1 ring-primary/20'
                      : 'border-border-default bg-background-base',
                    isFullWidth && 'col-span-2'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectFilter(filter)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-3.5 py-2.5 text-start"
                  >
                    <BookmarkSimpleIcon
                      weight={isActive ? 'fill' : 'regular'}
                      className={cn(
                        'size-4 shrink-0',
                        isActive ? 'text-primary' : 'text-text-tertiary'
                      )}
                    />
                    <TruncateText className="text-sm font-medium text-text-primary">
                      {filter.name}
                    </TruncateText>
                  </button>
                  <IconButton
                    type="button"
                    className="me-2 shrink-0 self-center"
                    variant="emptyDestructive"
                    size="iconXs"
                    tooltip={t('common.delete')}
                    disabled={deleteMutation.isPending}
                    onClick={() => setFilterPendingDelete(filter)}
                    icon={<TrashIcon weight="duotone" className="size-4" />}
                  />
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </div>
      <DeleteConfirmationDialog
        open={filterPendingDelete !== null}
        onOpenChange={(open) => !open && setFilterPendingDelete(null)}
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
