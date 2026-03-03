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
}

export function AdvancedFilterTrigger(props: AdvancedFilterTriggerProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { isBelow } = useBreakpoint();
  const [isOpen, setIsOpen] = useState(false);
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

  useEffect(() => {
    if (isHiddenOnCurrentBreakpoint && isOpen) {
      setIsOpen(false);
    }
  }, [isHiddenOnCurrentBreakpoint, isOpen]);

  const prefetchSavedFilters = useCallback(() => {
    if (!feature) {
      return;
    }

    void queryClient.prefetchQuery(api.savedFilters.queryOptions.list(feature));
  }, [feature, queryClient]);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      prefetchSavedFilters();
      props.advancedFilters.initialize();
    } else if (props.advancedFilters.hasPendingChanges) {
      props.advancedFilters.apply();
    }
  };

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
        align="end"
        sideOffset={8}
        className="sm:w-auto sm:max-w-4xl p-0 data-[state=open]:animate-none data-[state=closed]:animate-none"
      >
        <AdvancedFilterBuilder
          advancedFilters={props.advancedFilters}
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
