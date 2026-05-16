import { useEffect, useLayoutEffect, useState } from 'react';
import type { FilterGroup } from '@/@types/common/advanced-filters';
import type { FilterView } from '@/@types/common/components/data-table/advanced-filters/advanced-filter-builder';
import { hooks as savedFiltersHooks } from '@/lib/convex/data/saved-filters';
import {
  BookmarkSimpleIcon,
  FloppyDiskIcon,
  FunnelIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { FilterGroupContent } from '@/components/common/data-table/advanced-filters/filter-group-content';
import { SavedFiltersList } from '@/components/common/data-table/advanced-filters/saved-filters-list';
import { TruncateText } from '@/components/common/truncate-text';
import { DeleteConfirmationDialog } from '@/components/dialogts/common/delete-confirmation-dialog';
import { SaveFilterDialog } from '@/components/dialogts/common/save-filter-dialog';
import { Button } from '@/components/ui/button';
import { DrawerFooter } from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  type AdvancedFiltersResultHook,
  type SavedFilterActivationSource,
  useAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';

function ViewSwitchIconButton(props: {
  variant: 'outline';
  size: 'equal';
  className: string;
  onClick: () => void;
  icon: React.ElementType;
  iconProps: { className: string };
  tooltip: string;
}) {
  const [open, setOpen] = useState(false);
  const Icon = props.icon;

  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger
        render={
          <IconButton
            type="button"
            variant={props.variant}
            size={props.size}
            className={props.className}
            tooltip={false}
            onClick={() => {
              setOpen(false);
              requestAnimationFrame(props.onClick);
            }}
            icon={<Icon {...props.iconProps} />}
          />
        }
      />
      <TooltipContent>{props.tooltip}</TooltipContent>
    </Tooltip>
  );
}

interface AdvancedFilterBuilderProps {
  advancedFilters: AdvancedFiltersResultHook;
  onClose?: () => void;
  onDialogOpen?: () => void;
  onDialogClose?: () => void;
}

function buildSavedFilterData(
  advancedFilters: AdvancedFiltersResultHook,
  root: FilterGroup
) {
  const savedFilterContext = advancedFilters.getSavedFilterContext();

  return {
    root,
    serialized: serializeFilterForBackend(root),
    ...(savedFilterContext ? { context: savedFilterContext } : {})
  };
}

function restoreSavedFilterNameOnFailedOptimisticRename(
  advancedFilters: AdvancedFiltersResultHook,
  previousSavedFilter: NonNullable<AdvancedFiltersResultHook['savedFilter']>,
  optimisticName: string,
  source: SavedFilterActivationSource
) {
  const currentSavedFilter = advancedFilters.getSnapshot().savedFilter;
  if (
    currentSavedFilter?.id !== previousSavedFilter.id ||
    currentSavedFilter.name !== optimisticName
  ) {
    return;
  }

  advancedFilters.setSavedFilter(previousSavedFilter, source);
}

function FilterEmptyState(props: {
  onAddRule: () => void;
  onViewSaved: () => void;
  hasSavedFilters: boolean;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col min-w-md">
      <button
        type="button"
        onClick={props.onAddRule}
        className="flex items-center gap-3.5 w-full px-4 py-3.5 text-start hover:bg-background-elevated/50 cursor-pointer"
      >
        <div className="flex items-center justify-center size-10 rounded-xl bg-primary/8 ring-1 ring-primary/15 shrink-0">
          <FunnelIcon weight="duotone" className="size-5 text-primary" />
        </div>
        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
          <TruncateText
            as="p"
            className="text-sm font-medium text-text-primary"
          >
            {t('common.advancedFilter.emptyState.title')}
          </TruncateText>
          <TruncateText
            as="p"
            className="text-xs text-text-tertiary leading-relaxed"
          >
            {t('common.advancedFilter.emptyState.description')}
          </TruncateText>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-primary shrink-0">
          <PlusIcon weight="bold" className="size-3.5" />
          <TruncateText>
            {t('common.advancedFilter.emptyState.add')}
          </TruncateText>
        </div>
      </button>
      {props.hasSavedFilters && (
        <button
          type="button"
          onClick={props.onViewSaved}
          className="flex items-center gap-3.5 w-full px-4 py-3 text-start hover:bg-background-elevated/50 cursor-pointer border-t border-border-subtle"
        >
          <div className="flex items-center justify-center size-10 rounded-xl bg-primary/8 ring-1 ring-primary/15 shrink-0">
            <BookmarkSimpleIcon
              weight="duotone"
              className="size-5 text-primary"
            />
          </div>
          <div className="flex flex-col gap-0.5 flex-1 min-w-0">
            <TruncateText
              as="p"
              className="text-sm font-medium text-text-primary"
            >
              {t('common.advancedFilter.savedFilters')}
            </TruncateText>
            <TruncateText
              as="p"
              className="text-xs text-text-tertiary leading-relaxed"
            >
              {t('common.advancedFilter.savedFiltersDescription')}
            </TruncateText>
          </div>
        </button>
      )}
    </div>
  );
}

function FilterBuilderContent(
  props: AdvancedFilterBuilderProps & {
    hasSavedFilters: boolean;
    onViewSaved: () => void;
  }
) {
  const { t } = useTranslation();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const root = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.root
  );
  const hasPendingChanges = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.hasPendingChanges
  );
  const savedFilter = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.savedFilter
  );
  const savedFilterSource = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.savedFilterSource
  );
  const feature = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.feature
  );

  const createMutation = savedFiltersHooks.useCreateSavedFilter({
    onSuccess: (data) => {
      props.advancedFilters.setSavedFilter({ id: data.id, name: data.name });
    }
  });

  const updateMutation = savedFiltersHooks.useUpdateSavedFilter({
    onSuccess: (data) => {
      props.advancedFilters.setSavedFilter(
        { id: data.id, name: data.name },
        savedFilterSource ?? 'manual'
      );
    }
  });
  const deleteMutation = savedFiltersHooks.useDeleteSavedFilter();

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const canSave = feature && root.items.length > 0;

  function handleSaveDialogOpenChange(open: boolean) {
    setSaveDialogOpen(open);
    if (open) {
      props.onDialogOpen?.();

      return;
    }
    props.onDialogClose?.();
  }

  function handleSaveDialogOpen() {
    handleSaveDialogOpenChange(true);
  }

  function handleDeleteDialogOpenChange(open: boolean) {
    setDeleteDialogOpen(open);
    if (open) {
      props.onDialogOpen?.();

      return;
    }
    props.onDialogClose?.();
  }

  function clearAndCloseFilter() {
    props.onClose?.();
    setTimeout(() => props.advancedFilters.clearAll(), 200);
  }

  const handleSave = (name: string) => {
    if (!feature) return;

    const filterData = buildSavedFilterData(props.advancedFilters, root);

    if (savedFilter) {
      const previousSavedFilter = savedFilter;
      const optimisticName = name.trim();
      const source = savedFilterSource ?? 'manual';

      props.advancedFilters.setSavedFilter(
        { id: savedFilter.id, name: optimisticName },
        source
      );
      updateMutation.mutate(
        {
          filterId: savedFilter.id,
          body: { name, filterData }
        },
        {
          onSuccess: () => handleSaveDialogOpenChange(false),
          onError: () => {
            restoreSavedFilterNameOnFailedOptimisticRename(
              props.advancedFilters,
              previousSavedFilter,
              optimisticName,
              source
            );
          }
        }
      );
    } else {
      createMutation.mutate(
        { name, feature, filterData },
        {
          onSuccess: () => handleSaveDialogOpenChange(false)
        }
      );
    }
  };

  const handleApplyAndClose = () => {
    if (hasPendingChanges) {
      props.advancedFilters.apply();
    }
    if (hasPendingChanges && savedFilter && feature && canSave) {
      updateMutation.mutate(
        {
          filterId: savedFilter.id,
          body: {
            filterData: buildSavedFilterData(props.advancedFilters, root)
          }
        },
        {
          onSuccess: () => props.onClose?.()
        }
      );

      return;
    }
    props.onClose?.();
  };

  const handleRemoveFilter = () => {
    if (savedFilter) {
      handleDeleteDialogOpenChange(true);

      return;
    }

    clearAndCloseFilter();
  };

  const handleDeleteSavedFilter = () => {
    if (!savedFilter) {
      return;
    }

    // Dialog closes synchronously after onConfirm; close the popover first so
    // onDialogClose/showTemporarilyHidden does not reveal the panel again.
    props.onClose?.();

    deleteMutation.mutate(savedFilter.id, {
      onSuccess: () => {
        props.advancedFilters.clearAll();
      },
      onError: () => {
        toast.error(t('common.advancedFilter.deleteSavedFilterDialog.failed'));
      }
    });
  };

  useLayoutEffect(() => {
    if (!resolveAutoFocus(true)) {
      return;
    }

    let cancelled = false;
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        if (cancelled) return;
        focusAutoFocusTarget(
          document.querySelector<HTMLElement>(
            '[data-advanced-filter-first-value]'
          )
        );
      });
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(outerFrame);
      cancelAnimationFrame(innerFrame);
    };
  }, []);

  useEffect(() => {
    if (!saveDialogOpen) {
      return;
    }

    return () => {
      props.onDialogClose?.();
    };
  }, [props.onDialogClose, saveDialogOpen]);

  useEffect(() => {
    if (!deleteDialogOpen) {
      return;
    }

    return () => {
      props.onDialogClose?.();
    };
  }, [deleteDialogOpen, props.onDialogClose]);

  return (
    <form
      className="flex min-h-0 max-h-full flex-1 flex-col overflow-hidden"
      onSubmit={(event) => {
        event.preventDefault();
        handleApplyAndClose();
      }}
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="p-4">
          <FilterGroupContent
            advancedFilters={props.advancedFilters}
            group={root}
            depth={0}
            autoFocusFirstValue
          />
        </div>
      </div>
      <DrawerFooter className="shrink-0 flex-row items-center justify-between sm:flex-row sm:justify-between">
        <div className="flex items-center gap-1.5">
          <ViewSwitchIconButton
            variant="outline"
            size="equal"
            className="size-9 text-text-tertiary hover:text-error hover:border-error/30"
            onClick={handleRemoveFilter}
            icon={TrashIcon}
            iconProps={{ className: 'size-4.5' }}
            tooltip={t('common.advancedFilter.removeFilter')}
          />
          {canSave &&
            (savedFilter ? (
              <IconButton
                type="button"
                variant="outline"
                size="equal"
                className="size-9 text-text-secondary"
                onClick={handleSaveDialogOpen}
                icon={PencilSimpleIcon}
                iconProps={{ className: 'size-4.5' }}
                tooltip={t('common.advancedFilter.saveDialog.editTitle')}
              />
            ) : (
              <IconButton
                type="button"
                variant="outline"
                size="equal"
                className="size-9 text-text-secondary"
                onClick={handleSaveDialogOpen}
                icon={FloppyDiskIcon}
                iconProps={{ className: 'size-4.5' }}
                tooltip={t('common.advancedFilter.save')}
              />
            ))}
          {feature && props.hasSavedFilters && (
            <ViewSwitchIconButton
              variant="outline"
              size="equal"
              className="size-9 text-text-secondary"
              onClick={props.onViewSaved}
              icon={BookmarkSimpleIcon}
              iconProps={{ className: 'size-4.5' }}
              tooltip={t('common.advancedFilter.savedFilters')}
            />
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="h-9 px-4 whitespace-nowrap"
        >
          <TruncateText>{t('common.advancedFilter.saveChanges')}</TruncateText>
        </Button>
      </DrawerFooter>
      <SaveFilterDialog
        open={saveDialogOpen}
        onOpenChange={handleSaveDialogOpenChange}
        initialName={savedFilter?.name}
        isLoading={isSaving}
        onSave={handleSave}
      />
      <DeleteConfirmationDialog
        open={deleteDialogOpen && savedFilter !== null}
        onOpenChange={handleDeleteDialogOpenChange}
        title={t('common.advancedFilter.deleteSavedFilterDialog.title')}
        description={
          savedFilter
            ? t('common.advancedFilter.deleteSavedFilterDialog.description', {
                name: savedFilter.name
              })
            : undefined
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleDeleteSavedFilter}
      />
    </form>
  );
}

export function AdvancedFilterBuilder(props: AdvancedFilterBuilderProps) {
  const root = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.root
  );
  const feature = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.feature
  );
  const savedFilter = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.savedFilter
  );
  const savedFiltersQuery = savedFiltersHooks.useGetSavedFilters(
    feature ? { feature } : undefined
  );
  const isEmpty = root.items.length === 0;
  const hasSavedFilters =
    !!feature && (!!savedFilter || (savedFiltersQuery.data?.length ?? 0) > 0);
  const [forcedView, setForcedView] = useState<FilterView | null>(null);

  const activeView: FilterView = forcedView ?? (isEmpty ? 'empty' : 'builder');

  const handleViewBuilder = () => {
    if (isEmpty) {
      props.advancedFilters.addRule(root.id);
    }
    setForcedView(null);
  };

  const handleViewSaved = () => setForcedView('list');

  const handleFilterLoaded = () => {
    setForcedView(null);
  };

  return (
    <div
      className={cn(
        'flex w-max max-w-full flex-col',
        activeView === 'empty' && 'shrink-0',
        activeView === 'builder' && 'max-h-full min-h-[12rem] flex-1',
        activeView === 'list' && 'max-h-full min-h-0 flex-1'
      )}
    >
      {activeView === 'empty' && (
        <FilterEmptyState
          onAddRule={handleViewBuilder}
          onViewSaved={handleViewSaved}
          hasSavedFilters={hasSavedFilters}
        />
      )}
      {activeView === 'builder' && (
        <FilterBuilderContent
          advancedFilters={props.advancedFilters}
          hasSavedFilters={hasSavedFilters}
          onClose={props.onClose}
          onDialogOpen={props.onDialogOpen}
          onDialogClose={props.onDialogClose}
          onViewSaved={handleViewSaved}
        />
      )}
      {activeView === 'list' && (
        <SavedFiltersList
          advancedFilters={props.advancedFilters}
          onFilterLoaded={handleFilterLoaded}
        />
      )}
    </div>
  );
}
