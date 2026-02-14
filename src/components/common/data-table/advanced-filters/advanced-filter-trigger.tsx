import { useState } from 'react';
import { FunnelIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AdvancedFilterBuilder } from '@/components/common/data-table/advanced-filters/advanced-filter-builder';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import { cn } from '@/utils/common/cn';

interface AdvancedFilterTriggerProps {
  advancedFilters: UseAdvancedFiltersReturn;
}

export function AdvancedFilterTrigger(props: AdvancedFilterTriggerProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const isActive = props.advancedFilters.isActive;
  const ruleCount = props.advancedFilters.activeRuleCount;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      props.advancedFilters.initialize();
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="equal"
          className={cn(
            'relative min-w-10 max-md:px-3 transition-colors size-9 md:size-10 shrink-0 overflow-visible',
            (isOpen || isActive) && 'border-primary/40 bg-background-elevated'
          )}
          aria-label={t('common.advancedFilter.filter')}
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
        className="sm:w-auto sm:max-w-4xl sm:min-w-xl p-0"
      >
        <AdvancedFilterBuilder advancedFilters={props.advancedFilters} />
      </PopoverContent>
    </Popover>
  );
}
