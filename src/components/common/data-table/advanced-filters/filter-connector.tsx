import { useTranslation } from 'react-i18next';

import type { FilterConnector as FilterConnectorType } from '@/@types/common/advanced-filters';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common';

interface FilterConnectorProps {
  connector: FilterConnectorType;
  isFirst: boolean;
  onConnectorChange: (connector: FilterConnectorType) => void;
}

export function FilterConnector(props: FilterConnectorProps) {
  const { t } = useTranslation();

  if (props.isFirst) {
    return (
      <span className="text-xs font-medium text-text-tertiary w-14 shrink-0 ps-0.5">
        {t('common.advancedFilter.where')}
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex items-center gap-1 text-xs font-medium rounded-md px-1.5 py-0.5 w-14 shrink-0',
          'text-primary bg-primary/10 hover:bg-primary/15 transition-colors cursor-pointer'
        )}
      >
        {props.connector === 'and'
          ? t('common.advancedFilter.and')
          : t('common.advancedFilter.or')}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => props.onConnectorChange('and')}>
          {t('common.advancedFilter.and')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => props.onConnectorChange('or')}>
          {t('common.advancedFilter.or')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
