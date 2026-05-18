import { useCallback, useEffect, useRef } from 'react';
import { FunnelIcon } from '@phosphor-icons/react';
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
  const prepareFilters = useCallback(() => {
    props.advancedFilters.initialize();
  }, [props.advancedFilters]);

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
            className="absolute -top-1 -end-1 z-10 flex h-4 min-w-4 items-center justify-center rounded-full border border-background-base bg-primary px-1 py-0 text-[10px] leading-none text-primary-foreground tabular-nums"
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
