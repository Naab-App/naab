import type { FilterConnector as FilterConnectorType } from '@/@types/common/advanced-filters';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/menu';
import { cn } from '@/utils/common/cn';

interface FilterConnectorProps {
  connector: FilterConnectorType;
  isFirst: boolean;
  isEditable?: boolean;
  onConnectorChange: (connector: FilterConnectorType) => void;
}

export function FilterConnector(props: FilterConnectorProps) {
  const { t } = useTranslation();
  const connectorLabel =
    props.connector === 'and'
      ? t('common.advancedFilter.and')
      : t('common.advancedFilter.or');

  if (props.isFirst) {
    return (
      <span className="text-sm font-medium text-text-tertiary w-12 shrink-0 text-center whitespace-nowrap">
        {t('common.advancedFilter.where')}
      </span>
    );
  }

  if (!props.isEditable) {
    return (
      <span className="flex items-center justify-center gap-1.5 text-sm font-medium rounded-lg px-2.5 py-1 w-12 shrink-0 whitespace-nowrap text-text-secondary bg-background-elevated border border-border-default">
        {connectorLabel}
      </span>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          'flex items-center justify-center gap-1.5 text-sm font-medium rounded-lg px-2.5 py-1 w-12 shrink-0 whitespace-nowrap',
          'text-primary bg-primary/10 hover:bg-primary/15 transition-colors cursor-pointer'
        )}
      >
        {connectorLabel}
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
