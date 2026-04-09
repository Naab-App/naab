import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { FunnelIcon } from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { AdvancedFilterBuilder } from '@/components/common/data-table/advanced-filters/advanced-filter-builder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFiltersSelector
} from '@/hooks/common/use-advanced-filters';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { cn } from '@/utils/common/cn';

interface AdvancedFilterTriggerProps {
  advancedFilters: UseAdvancedFiltersReturn;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function AdvancedFilterTrigger(props: AdvancedFilterTriggerProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { isBelow } = useBreakpoint();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = props.open !== undefined;
  const isOpen = isControlled ? props.open : internalOpen;
  const isHiddenOnCurrentBreakpoint = isBelow('lg');
  const isActive = useAdvancedFiltersSelector(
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

    void queryClient.prefetchQuery(api.savedFilters.queryOptions.list(feature));
  }, [feature, queryClient]);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!isControlled) {
        setInternalOpen(open);
      }
      props.onOpenChange?.(open);
      if (open) {
        prefetchSavedFilters();
        props.advancedFilters.initialize();
      }
    },
    [
      isControlled,
      prefetchSavedFilters,
      props.advancedFilters,
      props.onOpenChange
    ]
  );

  useEffect(() => {
    if (!isHiddenOnCurrentBreakpoint || !isOpen) {
      return;
    }
    handleOpenChange(false);
  }, [handleOpenChange, isHiddenOnCurrentBreakpoint, isOpen]);

  if (isHiddenOnCurrentBreakpoint) {
    return null;
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="equal"
          className={cn(
            'relative max-md:px-3 size-10 shrink-0 overflow-visible',
            (isOpen || isActive) && 'border-primary/40 bg-background-elevated'
          )}
          aria-label={t('common.advancedFilter.filter')}
          onPointerEnter={prefetchSavedFilters}
          onFocusCapture={prefetchSavedFilters}
        >
          <FunnelIcon
            weight={isActive ? 'fill' : 'regular'}
            className={cn('size-4.5 shrink-0', isActive && 'text-primary')}
          />
          {isActive && ruleCount > 0 && (
            <Badge
              variant="default"
              className="absolute -top-1 -end-1 z-10 size-4 p-0 flex items-center justify-center text-[10px] leading-none bg-primary text-white rounded-full border border-background-base"
            >
              {ruleCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        nestedEnterAnimation
        align="end"
        sideOffset={8}
        className="flex h-auto max-h-[50dvh] flex-col overflow-hidden sm:w-auto sm:max-w-4xl p-0"
      >
        <AdvancedFilterBuilder
          advancedFilters={props.advancedFilters}
          onClose={() => handleOpenChange(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
