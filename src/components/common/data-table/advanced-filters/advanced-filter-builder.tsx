import { TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';

import { FilterGroupContent } from './filter-group-content';

interface AdvancedFilterBuilderProps {
  advancedFilters: UseAdvancedFiltersReturn;
}

export function AdvancedFilterBuilder(props: AdvancedFilterBuilderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col">
      <ScrollArea className="max-h-96">
        <div className="p-3">
          <FilterGroupContent
            advancedFilters={props.advancedFilters}
            group={props.advancedFilters.root}
            depth={0}
          />
        </div>
      </ScrollArea>
      <div className="px-3 pb-3 flex flex-col gap-3">
        <Separator />
        <Button
          variant="ghost"
          size="sm"
          className="w-fit h-7 text-xs text-error hover:text-error hover:bg-error/10 gap-1.5 px-2"
          onClick={props.advancedFilters.clearAll}
        >
          <TrashIcon className="size-3.5" weight="bold" />
          {t('common.advancedFilter.deleteFilter')}
        </Button>
      </div>
    </div>
  );
}
