import { useTranslation } from 'react-i18next';
import { FilterGroupContent } from '@/components/common/data-table/advanced-filters/filter-group-content';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  type UseAdvancedFiltersReturn,
  useAdvancedFiltersSelector
} from '@/hooks/common/use-advanced-filters';

interface AdvancedFilterBuilderProps {
  advancedFilters: UseAdvancedFiltersReturn;
}

export function AdvancedFilterBuilder(props: AdvancedFilterBuilderProps) {
  const { t } = useTranslation();
  const root = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.root
  );
  const hasPendingChanges = useAdvancedFiltersSelector(
    props.advancedFilters,
    (snapshot) => snapshot.hasPendingChanges
  );

  return (
    <div className="flex flex-col">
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
        <div className="flex items-center justify-end">
          <Button
            variant="primary"
            size="sm"
            className="h-8 px-3 whitespace-nowrap"
            onClick={props.advancedFilters.apply}
            disabled={!hasPendingChanges}
          >
            {t('common.apply')}
          </Button>
        </div>
      </div>
    </div>
  );
}
