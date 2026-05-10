import { useCallback, useEffect, useRef } from 'react';
import { queries as savedFilterQueries } from '@/lib/convex/data/saved-filters';
import { GC_TIME } from '@/lib/convex/query-timing';
import { FunnelIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AdvancedFilterBuilder } from '@/components/common/data-table/advanced-filters/advanced-filter-builder';
import { Badge } from '@/components/ui/badge';
import {
  useDynamicPopover,
  useDynamicPopoverTrigger
} from '@/components/ui/dynamic-popover';
import { IconButton } from '@/components/ui/icon-button';
import {
  type AdvancedFiltersResultHook,
  useAdvancedFiltersSelector
} from '@/hooks/common/advanced-filters';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { cn } from '@/utils/common/cn';

interface AdvancedFilterTriggerProps {
  advancedFilters: AdvancedFiltersResultHook;
}

export function AdvancedFilterTrigger(props: AdvancedFilterTriggerProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { isBelow } = useBreakpoint();
  const { close } = useDynamicPopover();
  const {
    ref,
    isActive: isPanelOpen,
    toggle,
    triggerProps
  } = useDynamicPopoverTrigger('filters', 0);
  const pointerToggleRef = useRef(false);
  const isHiddenOnCurrentBreakpoint = isBelow('lg');
  const isFilterActive = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.isActive
  );
  const ruleCount = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.activeRuleCount
  );
  const feature = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.feature
  );

  const prefetchSavedFilters = useCallback(() => {
    if (!feature) {
      return;
    }

    void queryClient
      .prefetchQuery({
        ...savedFilterQueries.list({ feature }),
        gcTime: GC_TIME.SHORT
      })
      .catch(() => undefined);
  }, [feature, queryClient]);

  const prepareFilters = useCallback(() => {
    prefetchSavedFilters();
    props.advancedFilters.initialize();
  }, [prefetchSavedFilters, props.advancedFilters]);

  const handleOpenRequest = useCallback(() => {
    if (!isPanelOpen) {
      prepareFilters();
    }
    toggle();
  }, [isPanelOpen, prepareFilters, toggle]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) {
        return;
      }

      pointerToggleRef.current = true;
      handleOpenRequest();
    },
    [handleOpenRequest]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (pointerToggleRef.current) {
        pointerToggleRef.current = false;

        return;
      }

      if (event.button === 0) {
        handleOpenRequest();
      }
    },
    [handleOpenRequest]
  );

  useEffect(() => {
    if (!isHiddenOnCurrentBreakpoint || !isPanelOpen) {
      return;
    }
    close();
  }, [close, isHiddenOnCurrentBreakpoint, isPanelOpen]);

  if (isHiddenOnCurrentBreakpoint) {
    return null;
  }

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className="inline-flex">
      <IconButton
        variant="outline"
        size="equal"
        className={cn(
          'relative max-md:px-3 size-10 shrink-0 overflow-visible',
          (isPanelOpen || isFilterActive) &&
            'border-primary/40 bg-background-elevated'
        )}
        tooltip={t('common.advancedFilter.filter')}
        icon={
          <FunnelIcon
            weight={isFilterActive ? 'fill' : 'regular'}
            className={cn(
              'size-4.5 shrink-0',
              isFilterActive && 'text-primary'
            )}
          />
        }
        onPointerDown={handlePointerDown}
        onClick={handleClick}
        onKeyDown={(event) =>
          (event.key === 'Enter' || event.key === ' ') &&
          (event.preventDefault(), handleOpenRequest())
        }
        {...triggerProps}
      >
        {isFilterActive && ruleCount > 0 && (
          <Badge
            variant="default"
            className="absolute -top-1 -end-1 z-10 size-4 p-0 flex items-center justify-center text-[10px] leading-none bg-primary text-white rounded-full border border-background-base"
          >
            {ruleCount}
          </Badge>
        )}
      </IconButton>
    </div>
  );
}

export function AdvancedFilterPanelContent(props: AdvancedFilterTriggerProps) {
  const { close, hideTemporarily, showTemporarilyHidden } = useDynamicPopover();

  return (
    <AdvancedFilterBuilder
      advancedFilters={props.advancedFilters}
      onClose={close}
      onDialogOpen={hideTemporarily}
      onDialogClose={showTemporarilyHidden}
    />
  );
}
