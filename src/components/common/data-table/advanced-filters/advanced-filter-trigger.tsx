import { FunnelIcon } from '@phosphor-icons/react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { cn } from '@/utils/common';

import { AdvancedFilterBuilder } from './advanced-filter-builder';

interface AdvancedFilterTriggerProps {
  advancedFilters: UseAdvancedFiltersReturn;
}

export function AdvancedFilterTrigger(props: AdvancedFilterTriggerProps) {
  const isActive = props.advancedFilters.isActive;
  const ruleCount = props.advancedFilters.activeRuleCount;

  const handleOpenChange = (open: boolean) => {
    if (open && !isActive) {
      props.advancedFilters.initialize();
    }
  };

  return (
    <Popover onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="equal"
          className={cn(
            'size-9 relative',
            isActive && 'border-primary/50 bg-primary/10'
          )}
        >
          <FunnelIcon
            weight={isActive ? 'fill' : 'regular'}
            className={cn('size-4.5', isActive && 'text-primary')}
          />
          {isActive && ruleCount > 0 && (
            <Badge
              variant="default"
              className="absolute -top-1.5 -end-1.5 size-4 p-0 flex items-center justify-center text-[10px] leading-none bg-primary text-white rounded-full"
            >
              {ruleCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="sm:w-auto sm:max-w-4xl sm:min-w-xl p-0"
      >
        <AdvancedFilterBuilder advancedFilters={props.advancedFilters} />
      </PopoverContent>
    </Popover>
  );
}
