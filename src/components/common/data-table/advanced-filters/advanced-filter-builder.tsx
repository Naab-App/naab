import { useEffect, useRef, useState } from 'react';
import { api } from '@/api';
import {
  BookmarkSimpleIcon,
  FloppyDiskIcon,
  FunnelIcon,
  PencilSimpleIcon,
  PlusIcon,
  TrashIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { FilterGroupContent } from '@/components/common/data-table/advanced-filters/filter-group-content';
import { SaveFilterDialog } from '@/components/common/data-table/advanced-filters/save-filter-dialog';
import { SavedFiltersList } from '@/components/common/data-table/advanced-filters/saved-filters-list';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFiltersSelector
} from '@/hooks/common/use-advanced-filters';
import { serializeFilterForBackend } from '@/utils/common/filter-serializer';

type FilterView = 'empty' | 'builder' | 'list';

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
          <Button
            type="button"
            variant={props.variant}
            size={props.size}
            className={props.className}
            onClick={() => {
              setOpen(false);
              requestAnimationFrame(props.onClick);
            }}
          >
            <Icon {...props.iconProps} />
          </Button>
        }
      />
      <TooltipContent>{props.tooltip}</TooltipContent>
    </Tooltip>
  );
}

interface AdvancedFilterBuilderProps {
  advancedFilters: UseAdvancedFiltersReturn;
  onClose?: () => void;
}

function FilterEmptyState(props: {
  onAddRule: () => void;
  onViewSaved: () => void;
  hasFeature: boolean;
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
          <p className="text-sm font-medium text-text-primary">
            {t('common.advancedFilter.emptyState.title')}
          </p>
          <p className="text-xs text-text-tertiary leading-relaxed">
            {t('common.advancedFilter.emptyState.description')}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-primary shrink-0">
          <PlusIcon weight="bold" className="size-3.5" />
          {t('common.advancedFilter.emptyState.add')}
        </div>
      </button>
      {props.hasFeature && (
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
            <p className="text-sm font-medium text-text-primary">
              {t('common.advancedFilter.savedFilters')}
            </p>
            <p className="text-xs text-text-tertiary leading-relaxed">
              {t('common.advancedFilter.savedFiltersDescription')}
            </p>
          </div>
        </button>
      )}
    </div>
  );
}

function FilterBuilderContent(
  props: AdvancedFilterBuilderProps & { onViewSaved: () => void }
) {
  const { t } = useTranslation();
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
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
  const feature = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.feature
  );

  const autoApplyTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const isInitialRenderRef = useRef(true);

  useEffect(() => {
    if (isInitialRenderRef.current) {
      isInitialRenderRef.current = false;

      return;
    }

    if (!hasPendingChanges) return;

    clearTimeout(autoApplyTimerRef.current);
    autoApplyTimerRef.current = setTimeout(() => {
      props.advancedFilters.apply();
    }, 500);

    return () => clearTimeout(autoApplyTimerRef.current);
  }, [root, hasPendingChanges, props.advancedFilters]);

  const createMutation = api.savedFilters.hooks.useCreateSavedFilter({
    onSuccess: (data) => {
      props.advancedFilters.setSavedFilter({ id: data.id, name: data.name });
      setSaveDialogOpen(false);
    }
  });

  const updateMutation = api.savedFilters.hooks.useUpdateSavedFilter({
    onSuccess: (data) => {
      props.advancedFilters.setSavedFilter({ id: data.id, name: data.name });
      setSaveDialogOpen(false);
    }
  });

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const canSave = feature && root.items.length > 0;

  const handleSave = (name: string) => {
    if (!feature) return;

    const filterData = {
      root: root,
      serialized: serializeFilterForBackend(root)
    };

    if (savedFilter) {
      updateMutation.mutate({
        filterId: savedFilter.id,
        body: { name, filterData },
        feature
      });
    } else {
      createMutation.mutate({ name, feature, filterData });
    }
  };

  const handleApplyAndClose = () => {
    clearTimeout(autoApplyTimerRef.current);
    if (hasPendingChanges) {
      props.advancedFilters.apply();
    }
    props.onClose?.();
  };

  const handleRemoveFilter = () => {
    props.onClose?.();
    setTimeout(() => props.advancedFilters.clearAll(), 200);
  };

  return (
    <form
      className="flex flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        handleApplyAndClose();
      }}
    >
      <ScrollArea className="max-h-[28rem]">
        <div className="p-4">
          <FilterGroupContent
            advancedFilters={props.advancedFilters}
            group={root}
            depth={0}
          />
        </div>
      </ScrollArea>
      <div className="px-4 pb-4 flex flex-col gap-3">
        <Separator />
        <div className="flex items-center justify-between gap-2">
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
                  onClick={() => setSaveDialogOpen(true)}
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
                  onClick={() => setSaveDialogOpen(true)}
                  icon={FloppyDiskIcon}
                  iconProps={{ className: 'size-4.5' }}
                  tooltip={t('common.advancedFilter.save')}
                />
              ))}
            {feature && (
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
            {t('common.advancedFilter.saveChanges')}
          </Button>
        </div>
      </div>
      <SaveFilterDialog
        open={saveDialogOpen}
        onOpenChange={setSaveDialogOpen}
        initialName={savedFilter?.name}
        isLoading={isSaving}
        onSave={handleSave}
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
  const isEmpty = root.items.length === 0;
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
    <div className="w-max">
      {activeView === 'empty' && (
        <FilterEmptyState
          onAddRule={handleViewBuilder}
          onViewSaved={handleViewSaved}
          hasFeature={!!feature}
        />
      )}
      {activeView === 'builder' && (
        <FilterBuilderContent
          advancedFilters={props.advancedFilters}
          onClose={props.onClose}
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
